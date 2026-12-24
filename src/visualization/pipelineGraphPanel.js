"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vscode = require("vscode");
const { buildGroupedPipelineGraph, buildGraphDot, filterGraphUpstream, validateGraphLayout } = require("./pipelineGraph");
const { renderGraphLayout } = require("./renderGraph");
const { getPipelineGraphHtml } = require("./webviewHtml");
const { openTargetDefinition } = require("./targetNavigation");
const { readPipelineRun } = require("../index/pipelineRun");

const LIVE_REFRESH_MS = 10_000;
const COMMAND_HISTORY_LIMIT = 100;
const DEFAULT_LAYOUT_OPTIONS = Object.freeze({
  direction: "LR", startGroup: null, endGroup: null, groupColumns: Object.freeze({}), graphWidth: null
});

// Own webview lifetimes and keep each view attached to its pipeline snapshot.
class PipelineGraphPanelController {
  constructor(context, indexManager, outputChannel, getPositronApi) {
    this.context = context;
    this.indexManager = indexManager;
    this.outputChannel = outputChannel;
    this.getPositronApi = getPositronApi;
    this.panels = new Map();
    this.pipelineActivities = new Map();
    this.commandActivities = new Map();
    this.goalTurnStatuses = new Map();
    this.commandActivityRevision = 0;
    this.targetReadHighlights = { root: null, names: [] };
    this.disposed = false;
    this.subscriptions = [
      indexManager.onDidRefresh(({ root, index, metadataOnly }) => {
        const entry = this.panels.get(root);
        if (entry) {
          entry.sourceRender = this.render(root, index, metadataOnly).catch((error) => this.reportError(error));
        }
      }),
      indexManager.onDidRemove(({ root }) => {
        const entry = this.panels.get(root);
        if (!entry) return;
        if (this.workspaceContains(root) && this.pipelineIsMissing(this.pipelineScript(root))) {
          entry.sourceRender = this.render(root, null).catch((error) => this.reportError(error));
        } else {
          entry.panel.dispose();
        }
      })
    ];
    const folderChanges = vscode.workspace.onDidChangeWorkspaceFolders?.(() => {
      for (const [root, entry] of this.panels) {
        if (!this.workspaceContains(root)) entry.panel.dispose();
      }
      for (const [key, activity] of this.pipelineActivities) {
        if (!this.workspaceContains(activity.root)) this.pipelineActivities.delete(key);
      }
      for (const [key, activity] of this.goalTurnStatuses) {
        if (!this.workspaceContains(activity.root)) this.goalTurnStatuses.delete(key);
      }
      for (const [key, activity] of this.commandActivities) {
        if (!this.workspaceContains(activity.root)) this.commandActivities.delete(key);
      }
    });
    if (folderChanges) this.subscriptions.push(folderChanges);
  }

  workspaceContains(root) {
    return Boolean(vscode.workspace.getWorkspaceFolder(vscode.Uri.file(root)));
  }

  pipelineScript(root) {
    return this.indexManager.getPipelineScript?.(root) || path.join(root, "_targets.R");
  }

  pipelineIsMissing(rootFile) {
    try {
      fs.statSync(rootFile);
      return false;
    } catch (error) {
      // Permissions and other I/O errors are not evidence of an empty workspace.
      return error.code === "ENOENT";
    }
  }

  reportError(error) {
    const message = `Unable to show the grouped pipeline: ${error.message || String(error)}`;
    this.outputChannel?.appendLine(message);
    void vscode.window.showErrorMessage(message);
  }

  async open(uri = vscode.window.activeTextEditor?.document.uri) {
    let root = uri ? this.indexManager.getPipelineRootForUri(uri) : null;
    let index;
    if (root) {
      // Explicitly opening a graph includes current unsaved editor buffers.
      await this.indexManager.refreshWorkspace(root);
      index = await this.indexManager.getIndexForUri(uri);
    } else {
      await this.indexManager.refreshAll();
      const candidates = [...this.indexManager.indices.values()].filter((candidate) => !candidate.stale);
      if (candidates.length === 1) {
        index = candidates[0];
      } else if (candidates.length > 1) {
        const picked = await vscode.window.showQuickPick(candidates.map((candidate) => ({
          label: path.basename(path.dirname(candidate.rootFile)),
          description: candidate.rootFile,
          index: candidate
        })), { placeHolder: "Choose the pipeline to visualize" });
        if (!picked) return;
        index = picked.index;
      } else {
        // File discovery has no index to return in a new workspace. Open a
        // graph for that workspace anyway; file watchers will fill it in later.
        const active = uri?.scheme === "file" ? vscode.workspace.getWorkspaceFolder(uri) : null;
        const folders = (vscode.workspace.workspaceFolders || []).filter((folder) => folder.uri.scheme === "file");
        if (active?.uri.scheme === "file") {
          root = active.uri.fsPath;
        } else if (folders.length === 1) {
          root = folders[0].uri.fsPath;
        } else if (folders.length > 1) {
          const picked = await vscode.window.showQuickPick(folders.map((folder) => ({
            label: folder.name,
            description: folder.uri.fsPath,
            root: folder.uri.fsPath
          })), { placeHolder: "Choose the workspace for the pipeline graph" });
          if (!picked) return;
          root = picked.root;
        }
      }
    }
    if (this.disposed) return;
    root = index ? path.dirname(index.rootFile) : root && path.resolve(root);
    if (!root || !this.workspaceContains(root)) {
      void vscode.window.showInformationMessage("Open a workspace folder to show its grouped pipeline graph.");
      return;
    }

    let entry = this.panels.get(root);
    if (entry) {
      entry.panel.reveal(vscode.ViewColumn.Beside);
      // The refresh above already sent this index to existing panels through
      // onDidRefresh. A missing pipeline has no index event to deliver it.
      if (!index) await this.render(root, null);
      return;
    } else {
      const mediaUri = vscode.Uri.joinPath(this.context.extensionUri, "media");
      const panel = vscode.window.createWebviewPanel(
        "tarborist.pipelineGraph",
        `Pipeline: ${path.basename(root)}`,
        vscode.ViewColumn.Beside,
        { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [mediaUri] }
      );
      entry = {
        panel,
        generation: 0,
        liveRefresh: null,
        refreshInProgress: false,
        sourceGraph: null,
        graph: null,
        viewGraph: null,
        upstreamTargets: [],
        layoutOptions: { ...DEFAULT_LAYOUT_OPTIONS },
        renderOptions: { ...DEFAULT_LAYOUT_OPTIONS },
        widthInfo: null,
        dot: "",
        svg: "",
        pendingGraph: null,
        renderRevision: 0
      };
      this.panels.set(root, entry);
      this.setLiveRefresh(root, entry, true);
      panel.onDidDispose(() => {
        clearInterval(entry.liveRefresh);
        entry.generation += 1;
        if (this.panels.get(root) === entry) {
          this.panels.delete(root);
        }
      });
      panel.onDidChangeViewState?.(({ webviewPanel }) => {
        if (!webviewPanel.visible || this.disposed || this.panels.get(root) !== entry) return;
        void this.flushPendingGraph(entry).catch(() => undefined);
        void this.publishTargetReads(root, entry).catch(() => undefined);
        void this.publishSignaledRun(root, entry).catch(() => undefined);
        void this.publishCommandActivity(root, entry).catch(() => undefined);
      });
      panel.webview.onDidReceiveMessage((message) => {
        void this.receiveMessage(root, entry, message).catch((error) => this.reportError(error));
      });
    }
    await this.render(root, index);
  }

  async render(root, index, metadataOnly = false) {
    const entry = this.panels.get(root);
    if (!entry || this.disposed) {
      return;
    }
    const rootFile = this.pipelineScript(root);
    const missingPipeline = (!index || index.stale) && this.pipelineIsMissing(rootFile);
    // Keep the last usable graph during transient index failures, except when
    // the script was deleted and the graph really has become empty.
    if ((!index || index.stale) && entry.graph && !entry.graph.missingPipeline && !missingPipeline) return;
    const graph = index && !index.stale ? buildGroupedPipelineGraph(index) : {
      rootFile,
      workspaceRoot: root,
      graphSource: "static",
      statusSource: "metadata",
      missingPipeline,
      partial: !missingPipeline,
      nodes: [],
      groups: [],
      edges: [],
      diagnostics: missingPipeline ? [] : [{
        file: rootFile,
        line: 1,
        character: 1,
        severity: "error",
        message: "The pipeline index is unavailable. Fix the source error and refresh the graph."
      }]
    };
    // Watchers can also refresh the index while live mode is active. Keep the
    // existing view and animation intact when they report the same snapshot.
    if ((missingPipeline || entry.liveRefresh || metadataOnly) && entry.graph === entry.sourceGraph
        && JSON.stringify(graph) === JSON.stringify(entry.graph)) {
      return;
    }
    entry.sourceGraph = graph;
    // Keep surviving focus targets by name when source order or membership changes.
    const availableTargets = new Set(graph.nodes.map((node) => node.name));
    entry.upstreamTargets = entry.upstreamTargets.filter((name) => availableTargets.has(name));
    // Group keys survive changes to source line numbers and rendered IDs.
    const availableGroups = new Set(graph.groups.map((group) => group.key));
    entry.layoutOptions = {
      ...entry.layoutOptions,
      startGroup: availableGroups.has(entry.layoutOptions.startGroup) ? entry.layoutOptions.startGroup : null,
      endGroup: availableGroups.has(entry.layoutOptions.endGroup) ? entry.layoutOptions.endGroup : null,
      groupColumns: Object.fromEntries(Object.entries(entry.layoutOptions.groupColumns)
        .filter(([key]) => availableGroups.has(key)))
    };
    await this.renderView(root, entry, graph, true, metadataOnly);
  }

  async renderView(root, entry, graph, preserveView = false, metadataOnly = false) {
    const generation = ++entry.generation;
    let viewGraph;
    let renderOptions;
    let dot;
    let svg;
    let widthInfo;
    try {
      // Validate against the full pipeline so a hidden group cannot conceal
      // incompatible layout choices. Filtering can then leave them dormant.
      renderOptions = validateGraphLayout(graph, entry.layoutOptions);
      entry.layoutOptions = renderOptions;
      viewGraph = filterGraphUpstream(graph, entry.upstreamTargets);
      dot = buildGraphDot(viewGraph, renderOptions);
      ({ dot, svg, widthInfo } = await renderGraphLayout(dot, renderOptions.graphWidth));
    } catch (error) {
      if (this.disposed || this.panels.get(root) !== entry || generation !== entry.generation) {
        return;
      }
      entry.upstreamTargets = entry.viewGraph?.upstreamTargets || [];
      entry.layoutOptions = { ...entry.renderOptions };
      await entry.panel.webview.postMessage?.({ type: "filterError", message: error.message || String(error) });
      throw error;
    }
    if (this.disposed || this.panels.get(root) !== entry || generation !== entry.generation) {
      return;
    }
    entry.graph = graph;
    entry.viewGraph = viewGraph;
    entry.renderOptions = renderOptions;
    entry.widthInfo = widthInfo;
    entry.dot = dot;
    entry.svg = svg;
    entry.renderRevision = generation;
    const webview = entry.panel.webview;
    if (webview.html && webview.postMessage &&
        (entry.panel.visible === false || (entry.panel.visible && (entry.liveRefresh || metadataOnly)))) {
      entry.pendingGraph = this.graphSnapshot(entry, preserveView);
      await this.flushPendingGraph(entry);
      return;
    }
    if (this.disposed || this.panels.get(root) !== entry || generation !== entry.generation) {
      return;
    }
    entry.pendingGraph = null;
    webview.html = getPipelineGraphHtml({
      liveRefresh: Boolean(entry.liveRefresh),
      viewRevision: entry.renderRevision,
      canRecordTypes: Boolean(this.getPositronApi && vscode.workspace.isTrusted),
      graph,
      viewGraph,
      svg,
      renderOptions,
      widthInfo,
      nonce: crypto.randomBytes(18).toString("base64"),
      scriptUri: webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, "media", "pipelineGraph.js")),
      modelScriptUri: webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, "media", "pipelineGraphModel.js")),
      styleUri: webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, "media", "pipelineGraph.css")),
      cspSource: webview.cspSource
    });
  }

  graphSnapshot(entry, preserveView) {
    const { graph, viewGraph, svg, renderOptions, widthInfo, renderRevision } = entry;
    return { type: "replaceGraph", graph, viewGraph, svg, renderOptions, widthInfo,
      viewRevision: renderRevision, preserveView };
  }

  async flushPendingGraph(entry) {
    const pending = entry.pendingGraph;
    if (!entry.panel.visible || !pending) return;
    if (await entry.panel.webview.postMessage?.(pending) && entry.pendingGraph === pending)
      entry.pendingGraph = null;
  }

  workspaceKey(folder) {
    if (typeof folder !== "string" || !path.isAbsolute(folder)) return null;
    const normalized = path.resolve(folder);
    return process.platform === "win32" ? normalized.toLowerCase() : normalized;
  }

  setTargetReadHighlights(folder, names) {
    if (this.disposed) return;
    const previous = this.targetReadHighlights.root;
    const root = this.workspaceKey(folder);
    const targets = root && Array.isArray(names)
      ? [...new Set(names.slice(0, 100).filter((name) =>
        typeof name === "string" && /^[A-Za-z.][A-Za-z0-9._]{0,127}$/.test(name)))]
      : [];
    this.targetReadHighlights = { root: targets.length ? root : null, names: targets };
    for (const [panelRoot, entry] of this.panels) {
      const key = this.workspaceKey(panelRoot);
      if (key === previous || key === this.targetReadHighlights.root)
        void this.publishTargetReads(panelRoot, entry).catch(() => undefined);
    }
  }

  async publishTargetReads(root, entry) {
    const names = this.workspaceKey(root) === this.targetReadHighlights.root ? this.targetReadHighlights.names : [];
    await entry.panel.webview.postMessage?.({ type: "targetReadHighlights", names });
  }

  // Display history belongs to the trusted workspace and stays in memory only.
  setCommandActivity(folder, runId, update, keepVisible = false) {
    if (this.disposed || typeof runId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(runId)) return;
    const key = this.workspaceKey(folder);
    if (!key || !this.workspaceContains(folder)) return;
    let activity = this.commandActivities.get(key);
    if (update === null) {
      if (activity?.entries.at(-1)?.runId !== runId || keepVisible === true) return;
      activity.entries.length = 0;
    } else {
      if (!update || typeof update !== "object" || Array.isArray(update) ||
          typeof update.goal !== "string" || typeof update.effects !== "string") return;
      const goal = update.goal.slice(0, 2048).replace(/[\s\x00-\x1f\x7f-\x9f]+/g, " ").trim();
      const effects = update.effects.slice(0, 2048).replace(/[\s\x00-\x1f\x7f-\x9f]+/g, " ").trim();
      if (!goal && !effects) return;
      if (!activity) {
        activity = { root: path.resolve(folder), nextNumber: 1, entries: [] };
        this.commandActivities.set(key, activity);
      }
      const match = activity.entries.find((entry) => entry.runId === runId);
      if (match) {
        if (match !== activity.entries.at(-1) || match.goal === goal && match.effects === effects) return;
        Object.assign(match, { goal, effects });
      } else {
        activity.entries.push({ runId, number: activity.nextNumber++, goal, effects });
        if (activity.entries.length > COMMAND_HISTORY_LIMIT) activity.entries.shift();
      }
    }
    this.refreshCommandActivity(key);
  }

  // UI-only status for an agent turn, independent of individual commands.
  // Only the current turn can complete, pause for a question, or clear itself.
  setGoalTurnStatus(folder, turnId, status) {
    if (this.disposed || !vscode.workspace.isTrusted || typeof turnId !== "string" ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(turnId) ||
        !["running", "resumed", "done", "clarification", null].includes(status)) return;
    const key = this.workspaceKey(folder);
    if (!key || !this.workspaceContains(folder)) return;
    const current = this.goalTurnStatuses.get(key);
    if (status !== "running" && current?.turnId !== turnId) return;
    if (status === "resumed") {
      if (current.status !== "clarification") return;
      status = "running";
    }
    if (current?.turnId === turnId && current.status === status) return;
    if (status === null) this.goalTurnStatuses.delete(key);
    else this.goalTurnStatuses.set(key, { root: path.resolve(folder), turnId, status });
    this.refreshCommandActivity(key);
  }

  refreshCommandActivity(key) {
    this.commandActivityRevision++;
    for (const [root, entry] of this.panels)
      if (this.workspaceKey(root) === key) void this.publishCommandActivity(root, entry).catch(() => undefined);
  }

  async publishCommandActivity(root, entry) {
    if (!entry.panel.visible || this.panels.get(root) !== entry) return;
    const activity = this.commandActivities.get(this.workspaceKey(root));
    await entry.panel.webview.postMessage?.({
      type: "commandActivity",
      revision: this.commandActivityRevision,
      goalStatus: vscode.workspace.isTrusted ? this.goalTurnStatuses.get(this.workspaceKey(root))?.status ?? null : null,
      entries: activity?.entries.map(({ number, goal, effects }) => ({ number, goal, effects })) ?? []
    });
  }

  setPipelineRunActivity(folder, runId, active) {
    if (this.disposed || typeof active !== "boolean" ||
        typeof runId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(runId)) return;
    const key = this.workspaceKey(folder);
    if (!key) return;
    let activity = this.pipelineActivities.get(key);
    if (!activity) {
      if (!active || !this.workspaceContains(folder)) return;
      activity = { root: path.resolve(folder), runs: new Map(), revision: 0, progressRevision: 0 };
      this.pipelineActivities.set(key, activity);
    }
    if (active) {
      if (activity.runs.has(runId)) return;
      activity.runs.set(runId, { startedAt: Date.now(), message: "", targets: new Map() });
    } else if (!activity.runs.delete(runId)) {
      return;
    }
    activity.revision++;
    activity.progressRevision++;
    for (const [root, entry] of this.panels) {
      if (this.workspaceKey(root) !== key) continue;
      void this.publishSignaledRun(root, entry).catch(() => undefined);
      // The last completion usually also changed persistent target states.
      // Keep live refresh semantics: no automatic scan if it was turned off.
      if (!activity.runs.size && entry.liveRefresh && entry.panel.visible && !entry.refreshInProgress) {
        entry.refreshInProgress = true;
        void this.refreshGraph(root, entry)
          .catch((error) => this.reportError(error))
          .finally(() => { entry.refreshInProgress = false; });
      }
    }
  }

  setPipelineProgress(folder, runId, update) {
    if (this.disposed || !update || typeof update !== "object" || Array.isArray(update)) return;
    const key = this.workspaceKey(folder);
    const activity = this.pipelineActivities.get(key);
    const run = activity?.runs.get(runId);
    if (!run || !this.workspaceContains(activity.root)) return;
    const { target, message, progress } = update;
    if (target !== undefined && (typeof target !== "string" || !/^[A-Za-z.][A-Za-z0-9._]{0,127}$/.test(target))) return;
    if (message !== undefined && typeof message !== "string") return;
    const validFraction = (value) => Number.isFinite(value) && value >= 0 && value <= 1;
    if (progress !== undefined && (!target || !(Array.isArray(progress)
      ? progress.length >= 2 && progress.length <= 4 && Array.from(progress).every(validFraction)
      : validFraction(progress)))) return;
    if (message === undefined && progress === undefined) return;
    const cleanMessage = message?.slice(0, 240).replace(/[\s\x00-\x1f\x7f-\x9f]+/g, " ").trim();
    if (!target) {
      if (run.message === cleanMessage) return;
      run.message = cleanMessage;
    } else {
      const previous = run.targets.get(target);
      const meters = Array.isArray(progress) ? [...progress] : progress;
      const next = { target, message: cleanMessage ?? previous?.message, progress: meters ?? previous?.progress };
      const sameProgress = previous?.progress === next.progress ||
        Array.isArray(previous?.progress) && Array.isArray(next.progress) &&
        previous.progress.length === next.progress.length &&
        previous.progress.every((fraction, i) => fraction === next.progress[i]);
      if (previous?.message === next.message && sameProgress) return;
      run.targets.delete(target);
      run.targets.set(target, next);
      if (run.targets.size > 100) run.targets.delete(run.targets.keys().next().value);
    }
    activity.progressRevision++;
    for (const [root, entry] of this.panels)
      if (this.workspaceKey(root) === key) void this.publishPipelineProgress(root, entry).catch(() => undefined);
  }

  async publishPipelineProgress(root, entry) {
    if (!entry.panel.visible || this.panels.get(root) !== entry) return;
    const activity = this.pipelineActivities.get(this.workspaceKey(root));
    if (!activity) return;
    const current = [...activity.runs.values()].at(-1);
    await entry.panel.webview.postMessage?.({
      type: "pipelineProgress",
      revision: activity.progressRevision,
      message: current?.message || "",
      targets: current ? [...current.targets.values()] : []
    });
  }

  signaledRun(root) {
    const activity = this.pipelineActivities.get(this.workspaceKey(root));
    if (!activity) return null;
    const current = [...activity.runs].at(-1);
    return current ? {
      state: "running", source: "extension", runId: "extension:" + current[0],
      startedAt: current[1].startedAt, active: [], done: []
    } : { state: "idle", source: "extension", active: [], done: [] };
  }

  async publishSignaledRun(root, entry) {
    const run = this.signaledRun(root);
    if (run && entry.panel.visible && this.panels.get(root) === entry)
      await entry.panel.webview.postMessage?.({ type: "pipelineRunStatus", run });
    await this.publishPipelineProgress(root, entry);
  }

  async refreshGraph(root, entry) {
    if (this.pipelineIsMissing(this.pipelineScript(root))) {
      await this.render(root, null);
    } else {
      await this.indexManager.refreshWorkspace(root);
      await entry.sourceRender;
    }
  }

  setLiveRefresh(root, entry, enabled) {
    clearInterval(entry.liveRefresh);
    entry.liveRefresh = enabled ? setInterval(async () => {
      if (!entry.panel.visible || entry.refreshInProgress) {
        return;
      }
      entry.refreshInProgress = true;
      try {
        await this.refreshGraph(root, entry);
      } catch (error) {
        this.reportError(error);
      } finally {
        entry.refreshInProgress = false;
      }
    }, LIVE_REFRESH_MS) : null;
  }

  async receiveMessage(root, entry, message) {
    if (this.disposed || this.panels.get(root) !== entry || !message || typeof message.type !== "string") {
      return;
    }
    if (message.type === "recordObjectTypes") {
      if (entry.recordingTypes || !entry.panel.visible || !vscode.workspace.isTrusted) return;
      const runtime = this.getPositronApi?.()?.runtime;
      if (typeof runtime?.executeCode !== "function") {
        await vscode.window.showInformationMessage("Open an R session in Positron to record stored target types.");
        return;
      }
      const candidates = (entry.sourceGraph?.nodes || [])
        .filter((node) => ["built", "last_warning"].includes(node.status))
        .map(({ name, objectType }) => ({ label: name, description: objectType }));
      if (!candidates.length) {
        await vscode.window.showInformationMessage("Build targets before recording their output types.");
        return;
      }
      entry.recordingTypes = true;
      try {
        const selected = await vscode.window.showQuickPick(candidates, {
          canPickMany: true,
          title: "Record object types",
          placeHolder: "Select trusted stored targets to load into R. Pick objects that fit in memory."
        });
        if (!selected?.length || this.disposed || this.panels.get(root) !== entry || !vscode.workspace.isTrusted) return;
        const helper = vscode.Uri.joinPath(this.context.extensionUri, "r", "object_types.R").fsPath;
        const store = path.join(root, "_targets");
        const names = selected.map(({ label }) => JSON.stringify(label)).join(", ");
        const code = [
          "base::local({",
          `  base::sys.source(${JSON.stringify(helper)}, envir = base::environment())`,
          `  print(tarborist_record_object_types(base::c(${names}), store = ${JSON.stringify(store)}))`,
          "})"
        ].join("\n");
        // The R session performs the explicit reads. The existing metadata
        // watcher refreshes badges when the hash-keyed table is published.
        await runtime.executeCode("r", code, true, false);
      } finally {
        entry.recordingTypes = false;
      }
      return;
    }
    if (message.type === "targetReadHighlightsReady" || message.type === "graphViewVisible") {
      if (!entry.pendingGraph && entry.svg && Number.isInteger(message.viewRevision) &&
          message.viewRevision < entry.renderRevision)
        entry.pendingGraph = this.graphSnapshot(entry, true);
      await this.flushPendingGraph(entry);
      await this.publishTargetReads(root, entry);
      await this.publishSignaledRun(root, entry);
      await this.publishCommandActivity(root, entry);
      return;
    }
    if (message.type === "pipelineRunStatus") {
      if (!entry.panel.visible || entry.readingRun || Date.now() - (entry.lastRunCheck || 0) < 1800) return;
      const key = this.workspaceKey(root);
      const activity = this.pipelineActivities.get(key);
      const revision = activity?.revision;
      const signaled = this.signaledRun(root);
      entry.readingRun = true;
      entry.lastRunCheck = Date.now();
      try {
        const run = entry.sourceGraph?.missingPipeline
          ? { state: "idle", active: [], done: [] }
          : await readPipelineRun(root, undefined, signaled?.state === "running" ? signaled.startedAt : undefined);
        // A native or metadata poll started before a signal must never undo
        // the status we already published on that signal.
        if (this.pipelineActivities.get(key) !== activity || activity?.revision !== revision) return;
        let display = run;
        if (signaled?.state === "running") {
          // Use fresh recorded target states as a visual aid, not as proof
          // that the pipeline is active. The extension owns that decision.
          const recorded = run.recorded || run;
          display = { ...recorded, ...signaled, done: recorded.done || [],
            completed: recorded.completed || [], skipped: recorded.skipped || [] };
          delete display.startedAt;
        } else if (signaled && run.state !== "running") {
          display = signaled;
        }
        if (!this.disposed && this.panels.get(root) === entry && entry.panel.visible)
          await entry.panel.webview.postMessage?.({ type: "pipelineRunStatus", run: display });
      } finally {
        entry.readingRun = false;
      }
      return;
    }
    if (message.type === "setLiveRefresh" && typeof message.enabled === "boolean") {
      this.setLiveRefresh(root, entry, message.enabled);
      return;
    }
    if (message.type === "refresh") {
      await this.refreshGraph(root, entry);
      return;
    }
    if (message.type === "setLayout") {
      const graph = entry.sourceGraph || entry.graph;
      const { direction, startGroup, endGroup } = message;
      // Omitted width fields preserve existing choices for older clients.
      const groupColumns = message.groupColumns === undefined ? entry.layoutOptions.groupColumns : message.groupColumns;
      const graphWidth = message.graphWidth === undefined ? entry.layoutOptions.graphWidth : message.graphWidth;
      const subpipelinesOnly = message.subpipelinesOnly === undefined ? entry.layoutOptions.subpipelinesOnly : message.subpipelinesOnly;
      if ((subpipelinesOnly !== undefined && typeof subpipelinesOnly !== "boolean") || !graph || !["LR", "TB", "RL", "BT"].includes(direction)
        || [startGroup, endGroup].some((key) => key !== null && (typeof key !== "string" || !key.length))
        || !groupColumns || typeof groupColumns !== "object" || Array.isArray(groupColumns)
        || Object.values(groupColumns).some((columns) => !Number.isSafeInteger(columns) || columns < 1)
        || (graphWidth !== null && (!Number.isSafeInteger(graphWidth) || graphWidth < 1 || graphWidth > 100000))) {
        return;
      }
      const availableGroups = new Set(graph.groups.map((group) => group.key));
      const missing = [startGroup, endGroup, ...Object.keys(groupColumns)]
        .filter((key) => key !== null && !availableGroups.has(key));
      if (missing.length) {
        if (entry.graph?.groups.some((group) => missing.includes(group.key))) {
          await entry.panel.webview.postMessage?.({
            type: "filterError",
            message: "One or more selected subpipelines are no longer in the current pipeline. Refresh the graph to see the updated subpipelines."
          });
        }
        return;
      }
      entry.layoutOptions = { ...entry.layoutOptions, direction, startGroup, endGroup, groupColumns, graphWidth };
      if (subpipelinesOnly) entry.layoutOptions.subpipelinesOnly = true;
      else delete entry.layoutOptions.subpipelinesOnly;
      await this.renderView(root, entry, graph);
      return;
    }
    if (message.type === "setUpstreamFilter") {
      const graph = entry.sourceGraph || entry.graph;
      const requested = Object.prototype.hasOwnProperty.call(message, "names")
        ? message.names : message.name === null ? [] : [message.name];
      if (!graph || !Array.isArray(requested)
        || requested.some((name) => typeof name !== "string" || !name.length)) {
        return;
      }
      const names = [...new Set(requested)];
      const availableTargets = new Set(graph.nodes.map((node) => node.name));
      const missing = names.filter((name) => !availableTargets.has(name));
      if (missing.length) {
        // A failed refresh can leave the preceding snapshot on screen. Release
        // its pending action if a visible selection was removed in newer source.
        if (entry.viewGraph?.nodes.some((node) => missing.includes(node.name))) {
          await entry.panel.webview.postMessage?.({
            type: "filterError",
            message: "One or more selected targets are no longer in the current pipeline. Refresh the graph to see the updated targets."
          });
        }
        return;
      }
      entry.upstreamTargets = names;
      await this.renderView(root, entry, graph);
      return;
    }
    if (message.type === "openTarget") {
      // Authorize the name from the displayed graph, then resolve its current
      // indexed definition. Source edits can move it while layout is pending.
      const target = entry.viewGraph?.nodes.find((node) => typeof message.name === "string"
        ? node.name === message.name : node.id === message.id);
      if (!target?.file) {
        return;
      }
      await openTargetDefinition(this.indexManager, target.name, { pipelineRoot: root });
      return;
    }
    if (message.type === "exportSvg" || message.type === "exportDot") {
      const format = message.type === "exportSvg" ? "svg" : "dot";
      // Capture the published view before the save dialog. A pending layout or
      // source refresh must not change the graph being exported mid-save.
      const content = format === "svg" ? entry.svg : entry.dot;
      const focus = entry.viewGraph?.upstreamTargets || [];
      const filename = focus.length > 1 ? `pipeline-upstream-${focus.length}-targets`
        : focus.length ? `pipeline-upstream-${focus[0].replace(/[^A-Za-z0-9_.-]/g, "_")}` : "pipeline";
      if (!content) {
        return;
      }
      const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(path.join(root, `${filename}.${format}`)),
        filters: format === "svg" ? { "SVG image": ["svg"] } : { "Graphviz DOT": ["dot"] }
      });
      if (uri) {
        await vscode.workspace.fs.writeFile(uri, Buffer.from(content, "utf8"));
      }
    }
  }

  dispose() {
    this.disposed = true;
    for (const subscription of this.subscriptions) {
      subscription.dispose();
    }
    for (const { panel } of this.panels.values()) {
      panel.dispose();
    }
    this.panels.clear();
    this.pipelineActivities.clear();
    this.commandActivities.clear();
    this.goalTurnStatuses.clear();
  }
}

function registerPipelineGraphCommand(context, indexManager, outputChannel, getPositronApi) {
  const controller = new PipelineGraphPanelController(context, indexManager, outputChannel, getPositronApi);
  context.subscriptions.push(controller);
  context.subscriptions.push(vscode.commands.registerCommand("tarborist.showPipelineGraph", async (uri) => {
    try {
      await controller.open(uri);
    } catch (error) {
      controller.reportError(error);
    }
  }));
  return controller;
}

module.exports = { PipelineGraphPanelController, registerPipelineGraphCommand };
