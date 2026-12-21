"use strict";

// Rich markdown hovers for direct targets, generated targets, pipeline objects,
// and tar_map() generator calls.
const vscode = require("vscode");

const { findNodeAt, matchesCall, unpackArguments } = require("../parser/ast");
const { isParserUnavailableError, parseText, runParserOperation } = require("../parser/treeSitter");
const { getTargetLocation } = require("../targetLocation");
const { formatTimestampInTimeZone } = require("../index/targetsMeta");
const { formatLocation, normalizeFile } = require("../util/paths");
const { containsPosition } = require("../util/ranges");
const { findCompletionRegion, findGeneratorAtPosition, findTargetAtPosition, getCurrentIndexForDocument, isRequestCurrent } = require("./shared");

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_INLINE_DIRECT_TARGETS = 5;
const MAX_INLINE_INVALIDATION_PATHS = 3;

function createMarkdown() {
  // Hover links trigger extension commands, so mark only those commands as trusted.
  const markdown = new vscode.MarkdownString();
  markdown.isTrusted = {
    enabledCommands: ["tarborist.openLocation", "tarborist.showTargetList"]
  };
  markdown.supportThemeIcons = true;
  return markdown;
}

function getHoverTargets(index) {
  return index.completionTargets || index.targets || new Map();
}

function getHoverGraph(index) {
  return index.completionGraph || index.graph;
}

function commandLinkForTarget(target) {
  if (!target) {
    return null;
  }

  const payload = getTargetLocation(target);
  const encoded = encodeURIComponent(JSON.stringify([payload]));
  return `[\`${target.name}\`](command:tarborist.openLocation?${encoded})`;
}

function buildRelatedDepthMap(adjacency, rootTargetName) {
  const depths = new Map([[rootTargetName, 0]]);
  const queue = [rootTargetName];

  while (queue.length) {
    const current = queue.shift();
    const currentDepth = depths.get(current) || 0;
    for (const relatedTarget of adjacency.get(current) || []) {
      if (depths.has(relatedTarget)) {
        continue;
      }

      depths.set(relatedTarget, currentDepth + 1);
      queue.push(relatedTarget);
    }
  }

  depths.delete(rootTargetName);
  return depths;
}

function buildDownstreamDepthMap(graph, rootTargetName) {
  return buildRelatedDepthMap(graph.upstreamToDownstream || new Map(), rootTargetName);
}

function buildUpstreamDepthMap(graph, rootTargetName) {
  return buildRelatedDepthMap(graph.downstreamToUpstream || new Map(), rootTargetName);
}

function formatBindings(bindings) {
  const entries = Object.entries(bindings || {});
  if (!entries.length) {
    return "`none`";
  }

  return entries
    .map(([name, value]) => `- **${name}**: \`${value}\``)
    .join("\n");
}

function formatTargetObjectLinks(targets) {
  const links = targets
    .map((target) => commandLinkForTarget(target))
    .filter(Boolean);

  return links.length ? links.join(", ") : "`None`";
}

function buildTargetListLabel(target, options = {}) {
  const indirectDistance = options.indirectDistance;
  if (Number.isFinite(indirectDistance) && indirectDistance >= 2) {
    return `[+${indirectDistance - 1}] ${target.name}`;
  }

  return target.name;
}

function sortTargetListTargets(targets, options = {}) {
  return targets.slice().sort((left, right) => {
    const leftDepth = options.indirectDepths ? (options.indirectDepths.get(left.name) || Number.MAX_SAFE_INTEGER) : 1;
    const rightDepth = options.indirectDepths ? (options.indirectDepths.get(right.name) || Number.MAX_SAFE_INTEGER) : 1;

    if (leftDepth !== rightDepth) {
      return leftDepth - rightDepth;
    }

    return left.name.localeCompare(right.name);
  });
}

function commandLinkForTargetList(index, label, title, targets, root, options = {}) {
  if (!targets.length) {
    return `\`${label}\``;
  }

  // Large related target sets are easier to inspect through a quick-pick than
  // by dumping every target directly into the hover.
  const orderedTargets = sortTargetListTargets(targets, options);
  const payload = {
    targets: orderedTargets.map((target) => {
      const destination = getTargetLocation(target);
      const indirectDistance = options.indirectDepths ? options.indirectDepths.get(target.name) : null;

      return {
        description: buildTargetListDescription(index, target, root, destination, {
          direct: options.direct === true,
          indirectDistance
        }),
        file: destination.file,
        label: buildTargetListLabel(target, {
          indirectDistance
        }),
        name: target.name,
        range: destination.range
      };
    }),
    title
  };
  const encoded = encodeURIComponent(JSON.stringify([payload]));
  return `[\`${label}\`](command:tarborist.showTargetList?${encoded})`;
}

function buildRelatedSummaryValue(index, root, targetName, directTargets, furtherTargets, options) {
  if (!directTargets.length) {
    return "`0`";
  }

  const directValue = directTargets.length <= MAX_INLINE_DIRECT_TARGETS
    ? formatTargetObjectLinks(directTargets)
    : commandLinkForTargetList(index, `(${directTargets.length})`, `${options.directTitle} of ${targetName}`, directTargets, root, {
      direct: true
    });

  if (!furtherTargets.length) {
    return directValue;
  }

  const indirectDepths = options.buildDepthMap(getHoverGraph(index), targetName);
  return `${directValue}, ${commandLinkForTargetList(index, `(+${furtherTargets.length} further)`, `${options.furtherTitle} of ${targetName}`, furtherTargets, root, {
    indirectDepths
  })}`;
}

function buildDownstreamSummaryValue(index, root, targetName, directDownstreamTargets, furtherDownstreamTargets) {
  return buildRelatedSummaryValue(index, root, targetName, directDownstreamTargets, furtherDownstreamTargets, {
    buildDepthMap: buildDownstreamDepthMap,
    directTitle: "Direct downstream",
    furtherTitle: "Further downstream"
  });
}

function buildUpstreamSummaryValue(index, root, targetName, directUpstreamTargets, furtherUpstreamTargets) {
  return buildRelatedSummaryValue(index, root, targetName, directUpstreamTargets, furtherUpstreamTargets, {
    buildDepthMap: buildUpstreamDepthMap,
    directTitle: "Direct upstream",
    furtherTitle: "Further upstream"
  });
}

function buildProviderParseContext(document, position, phase) {
  let lineText = "";
  let word = "";

  try {
    lineText = document.lineAt(position.line).text;
  } catch (_error) {
    lineText = "";
  }

  try {
    const wordRange = document.getWordRangeAtPosition(position, /[A-Za-z.][A-Za-z0-9._]*/);
    word = wordRange ? document.getText(wordRange) : "";
  } catch (_error) {
    word = "";
  }

  return {
    character: position.character,
    file: document.uri.fsPath,
    line: position.line + 1,
    linePreview: lineText.trim().slice(0, 200),
    phase,
    word
  };
}

function appendInfoSection(markdown) {
  markdown.appendMarkdown("---\n\n");
}

function appendFieldRows(markdown, rows) {
  markdown.appendMarkdown("|  |  |\n");
  markdown.appendMarkdown("| :--- | :--- |\n");
  for (const row of rows) {
    markdown.appendMarkdown(`| **${row.label}** | ${row.value} |\n`);
  }
  markdown.appendMarkdown("\n");
}

function buildTargetOptionRows(target) {
  const cueText = target.options && target.options.cue;
  const parallelTexts = target.options && Array.isArray(target.options.parallel) ? target.options.parallel : [];
  const rows = [];

  if (cueText) {
    rows.push({
      label: "Cue",
      value: `\`${cueText}\``
    });
  }

  if (parallelTexts.length) {
    rows.push({
      label: "Parallel",
      value: parallelTexts.map((text) => `\`${text}\``).join("<br>")
    });
  }

  return rows;
}

function buildMetaStatus(meta, progress = null) {
  if (progress === "canceled") {
    return "`canceled`";
  }

  if (!meta) {
    return null;
  }

  if (meta.hasWarnings && meta.hasError) {
    return "`warning + error`";
  }

  if (meta.hasError) {
    return "`error`";
  }

  if (meta.hasWarnings) {
    return "`warning`";
  }

  return "`clean`";
}

function hasMetaTimestamp(meta) {
  return Boolean(meta && Number.isFinite(meta.timestampMs));
}

function formatMetaUpdated(meta) {
  if (!meta) {
    return null;
  }

  if (!hasMetaTimestamp(meta)) {
    return "`not built yet`";
  }

  const age = formatMetaAge(meta);
  if (!age) {
    return `\`${formatMetaTime(meta)}\``;
  }

  return `\`${age}, ${formatMetaTime(meta)}\``;
}

function getConfiguredTimeZone() {
  if (!vscode.workspace || typeof vscode.workspace.getConfiguration !== "function") {
    return "";
  }

  return vscode.workspace.getConfiguration("tarborist").get("timeZone", "");
}

function formatMetaTime(meta) {
  if (!hasMetaTimestamp(meta)) {
    return meta && meta.time ? meta.time : "";
  }

  return formatTimestampInTimeZone(meta.timestampMs, getConfiguredTimeZone());
}

function formatMetaAge(meta) {
  if (!meta || !Number.isFinite(meta.timestampMs)) {
    return null;
  }

  const elapsedDays = Math.max(0, Math.floor((Date.now() - meta.timestampMs) / DAY_MS));
  const dayLabel = elapsedDays === 1 ? "day" : "days";
  return `${elapsedDays} ${dayLabel} ago`;
}

function buildTargetListDescription(index, target, root, destination, options = {}) {
  const location = formatLocation(root, destination.file, destination.range);
  const directPrefix = options.direct ? "<direct> " : "";
  const meta = index.targetsMeta && index.targetsMeta.get(target.name);
  if (meta && !hasMetaTimestamp(meta)) {
    return `${directPrefix}${location} (not built yet)`;
  }

  const age = formatMetaAge(meta);
  const suffixParts = age ? [`updated ${age}`] : [];

  return suffixParts.length
    ? `${directPrefix}${location} (${suffixParts.join(", ")})`
    : `${directPrefix}${location}`;
}

function appendTextBlock(markdown, title, text) {
  if (!text) {
    return;
  }

  markdown.appendMarkdown(`\n**${title}**\n\n`);
  markdown.appendMarkdown("```text\n");
  markdown.appendMarkdown(`${text}\n`);
  markdown.appendMarkdown("```\n");
}

function buildMetaRows(index, target) {
  const meta = index.targetsMeta && index.targetsMeta.get(target.name);
  const progress = index.targetsProgress && index.targetsProgress.get(target.name);
  if (!meta && progress !== "canceled") {
    return [];
  }

  const rows = [];
  const updated = formatMetaUpdated(meta);
  if (updated) {
    rows.push({
      label: "Updated",
      value: updated
    });
  }

  rows.push({
    label: "Status",
    value: buildMetaStatus(meta, progress)
  });

  if (meta && meta.runtime) {
    rows.push({
      label: "Runtime",
      value: `\`${meta.runtime}\``
    });
  }

  if (meta && meta.size) {
    rows.push({
      label: meta.sizeLabel || "Size",
      value: `\`${meta.size}\``
    });
  }

  return rows;
}

function findShortestTargetPath(graph, sourceName, targetName) {
  if (!graph || !graph.upstreamToDownstream || sourceName === targetName) {
    return sourceName === targetName ? [sourceName] : [];
  }

  const queue = [[sourceName]];
  const seen = new Set([sourceName]);
  while (queue.length) {
    const path = queue.shift();
    const current = path[path.length - 1];
    for (const next of graph.upstreamToDownstream.get(current) || []) {
      if (seen.has(next)) {
        continue;
      }

      const nextPath = [...path, next];
      if (next === targetName) {
        return nextPath;
      }

      seen.add(next);
      queue.push(nextPath);
    }
  }

  return [];
}

function compactTargetPath(path) {
  if (path.length <= 4) {
    return path;
  }

  return [path[0], "...", path[path.length - 2], path[path.length - 1]];
}

function formatInvalidationPath(index, path) {
  return compactTargetPath(path)
    .map((targetName) => {
      if (targetName === "...") {
        return "`...`";
      }

      return commandLinkForTarget(getHoverTargets(index).get(targetName)) || `\`${targetName}\``;
    })
    .join(" -> ");
}

function getInvalidationSourceNames(index, targetName, invalidationState) {
  if (!index || !targetName || !invalidationState) {
    return [];
  }

  const graph = getHoverGraph(index);
  const ancestors = graph && graph.ancestors ? (graph.ancestors.get(targetName) || new Set()) : new Set();
  const targetBuiltRevision = invalidationState.builtRevisions && typeof invalidationState.builtRevisions.get === "function"
    ? (invalidationState.builtRevisions.get(targetName) || 0)
    : 0;
  const sources = new Set();

  for (const sourceName of invalidationState.changedTargets || []) {
    if (sourceName === targetName || ancestors.has(sourceName)) {
      sources.add(sourceName);
    }
  }

  for (const [sourceName, revision] of invalidationState.outputRevisions || []) {
    if (revision > targetBuiltRevision && (sourceName === targetName || ancestors.has(sourceName))) {
      sources.add(sourceName);
    }
  }

  return [...sources].sort();
}

function buildInvalidationSummary(index, target, invalidationState) {
  if (!target || !invalidationState) {
    return null;
  }

  if ((invalidationState.changedTargets || new Set()).has(target.name)) {
    return "$(circle-filled) `changed here`";
  }

  if (!(invalidationState.downstreamTargets || new Set()).has(target.name)) {
    return null;
  }

  const graph = getHoverGraph(index);
  const sourceNames = getInvalidationSourceNames(index, target.name, invalidationState);
  const paths = sourceNames
    .map((sourceName) => findShortestTargetPath(graph, sourceName, target.name))
    .filter((path) => path.length);

  if (!paths.length) {
    return "$(warning) `upstream changes`";
  }

  const visiblePaths = paths.slice(0, MAX_INLINE_INVALIDATION_PATHS);
  const suffix = paths.length > visiblePaths.length
    ? `; \`+${paths.length - visiblePaths.length} more\``
    : "";
  return `$(warning) ${visiblePaths.map((path) => formatInvalidationPath(index, path)).join("; ")}${suffix}`;
}

function buildInvalidationRows(index, target, invalidationState) {
  const summary = buildInvalidationSummary(index, target, invalidationState);
  return summary
    ? [{
      label: "Invalidation",
      value: summary
    }]
    : [];
}

function appendMetaDetails(markdown, index, target) {
  const meta = index.targetsMeta && index.targetsMeta.get(target.name);
  if (!meta) {
    return;
  }

  appendTextBlock(markdown, "Warnings", meta.warnings);
  appendTextBlock(markdown, "Error", meta.error);
}

function flattenTargetsFromValue(value) {
  if (!value) {
    return [];
  }

  if (value.kind === "TargetObject") {
    return [value.target];
  }

  if (value.kind === "TargetList") {
    return value.items.flatMap((item) => flattenTargetsFromValue(item));
  }

  if (value.kind === "StaticMap") {
    return value.targets.slice();
  }

  return [];
}

function collectTargetsFromListCall(index, file, document, position) {
  // Hovering the pipeline's final list(...) should reveal which targets or
  // sourced pipeline objects that list contributes.
  const record = index.files.get(file);
  if (!record) {
    return [];
  }

  const tree = parseText(document.getText(), buildProviderParseContext(document, position, "hoverProvider"));
  const node = findNodeAt(tree.rootNode, position);
  if (!node || node.type !== "identifier" || node.text !== "list") {
    return [];
  }

  const listCall = node.parent && node.parent.type === "call" && matchesCall(node.parent, new Set(["list"]))
    ? node.parent
    : null;
  if (!listCall) {
    return [];
  }

  const functionNode = listCall.childForFieldName ? listCall.childForFieldName("function") : null;
  if (functionNode !== node) {
    return [];
  }

  const targets = [];
  for (const argument of unpackArguments(listCall)) {
    if (!argument.value) {
      continue;
    }

    if (argument.value.type === "identifier") {
      targets.push(...flattenTargetsFromValue(record.exportedSymbols.get(argument.value.text)));
      continue;
    }

    for (const target of index.targets.values()) {
      if (target.file === file && target.fullRange.start.line === argument.value.startPosition.row && target.fullRange.start.character === argument.value.startPosition.column) {
        targets.push(target);
      }
    }
  }

  return targets;
}

function buildTargetHover(index, root, target, invalidationState = null) {
  // Target hovers are the main navigation surface: show graph info and link
  // related targets directly from the hover body.
  const markdown = createMarkdown();
  const hoverTargets = getHoverTargets(index);
  const hoverGraph = getHoverGraph(index);
  const disabledInFinalPipeline = !index.targets.has(target.name);
  const directUpstreamTargets = [...(hoverGraph.downstreamToUpstream.get(target.name) || new Set())]
    .sort()
    .map((targetName) => hoverTargets.get(targetName))
    .filter(Boolean);
  const directUpstreamNames = new Set(directUpstreamTargets.map((upstreamTarget) => upstreamTarget.name));
  const upstreamTargets = [...(hoverGraph.ancestors.get(target.name) || new Set())]
    .sort()
    .map((targetName) => hoverTargets.get(targetName))
    .filter(Boolean);
  const furtherUpstreamTargets = upstreamTargets.filter((upstreamTarget) => !directUpstreamNames.has(upstreamTarget.name));
  const upstreamSummaryValue = buildUpstreamSummaryValue(index, root, target.name, directUpstreamTargets, furtherUpstreamTargets);
  const directDownstreamTargets = [...(hoverGraph.upstreamToDownstream.get(target.name) || new Set())]
    .sort()
    .map((targetName) => hoverTargets.get(targetName))
    .filter(Boolean);
  const directDownstreamNames = new Set(directDownstreamTargets.map((downstreamTarget) => downstreamTarget.name));
  const downstreamTargets = [...(hoverGraph.descendants.get(target.name) || new Set())]
    .sort()
    .map((targetName) => hoverTargets.get(targetName))
    .filter(Boolean);
  const furtherDownstreamTargets = downstreamTargets.filter((downstreamTarget) => !directDownstreamNames.has(downstreamTarget.name));
  const downstreamSummaryValue = buildDownstreamSummaryValue(index, root, target.name, directDownstreamTargets, furtherDownstreamTargets);
  const targetHeaderLink = commandLinkForTarget(target) || `\`${target.name}\``;

  const headerIcon = target.generated && target.generator ? "$(symbol-array) Generated target" : "$(symbol-field) Target";
  markdown.appendMarkdown(`### ${headerIcon} ${targetHeaderLink}\n\n`);
  if (target.description) {
    markdown.appendText(target.description);
    markdown.appendMarkdown("\n\n");
  }
  if (target.outputClass) {
    markdown.appendMarkdown("**Output class:** ");
    markdown.appendText(target.outputClass);
    markdown.appendMarkdown("\n\n");
  }

  if (target.generated && target.generator) {
    appendInfoSection(markdown);
    appendFieldRows(markdown, [
      {
        label: "Origin",
        value: `\`${formatLocation(root, target.generator.file, target.generator.range)}\``
      },
      {
        label: "Template",
        value: `\`${target.generator.templateName}\``
      },
      {
        label: "Downstream",
        value: downstreamSummaryValue
      },
      {
        label: "Siblings",
          value: (target.generator.generatedNamesPreview || []).length
          ? target.generator.generatedNamesPreview.map((name) => commandLinkForTarget(hoverTargets.get(name)) || `\`${name}\``).join(", ")
          : "`None`"
      },
      ...buildTargetOptionRows(target),
      ...buildInvalidationRows(index, target, invalidationState),
      ...buildMetaRows(index, target)
    ]);
    appendMetaDetails(markdown, index, target);
    markdown.appendMarkdown(`\n**Bindings**\n${formatBindings(target.generator.bindings)}\n`);
  } else {
    appendInfoSection(markdown);
    appendFieldRows(markdown, [
      {
        label: "Defined in",
        value: `\`${formatLocation(root, target.file, target.nameRange)}\``
      },
      {
        label: "Upstream",
        value: upstreamSummaryValue
      },
      {
        label: "Downstream",
        value: downstreamSummaryValue
      },
      ...buildTargetOptionRows(target),
      ...buildInvalidationRows(index, target, invalidationState),
      ...buildMetaRows(index, target)
    ]);
    appendMetaDetails(markdown, index, target);

    if (disabledInFinalPipeline) {
      markdown.appendMarkdown(`\n> $(circle-slash) Disabled in the final pipeline.\n`);
    }

    if (index.partial) {
      markdown.appendMarkdown(`\n> $(warning) Static analysis is partial.\n`);
    }
  }

  return new vscode.Hover(markdown);
}

function findGeneratedRegionTargetAtPosition(index, file, point) {
  const region = findCompletionRegion(index, file, point);
  if (!region || !region.generated || !Array.isArray(region.enclosingTargets)) {
    return null;
  }

  const targets = getHoverTargets(index);
  for (const targetName of region.enclosingTargets) {
    const target = targets.get(targetName);
    if (target) {
      return target;
    }
  }

  return null;
}

class TargetHoverProvider {
  constructor(indexManager, invalidationProvider = null) {
    this.indexManager = indexManager;
    this.invalidationProvider = invalidationProvider;
  }

  getInvalidationState(uri, fallbackRoot = null) {
    if (!this.invalidationProvider || typeof this.invalidationProvider.getInvalidationState !== "function") {
      return null;
    }

    const root = this.indexManager && typeof this.indexManager.getPipelineRootForUri === "function"
      ? this.indexManager.getPipelineRootForUri(uri)
      : fallbackRoot;
    return root ? this.invalidationProvider.getInvalidationState(root) : null;
  }

  tryBuildHover(index, root, file, document, point, invalidationState = null) {
    const target = findTargetAtPosition(index, file, point, {
      includeSynthetic: true
    });
    if (target) {
      return buildTargetHover(index, root, target, invalidationState);
    }

    const wordRange = document.getWordRangeAtPosition(point, /[A-Za-z.][A-Za-z0-9._]*/);
    const record = index.files.get(file);
    if (record && wordRange) {
      const symbol = document.getText(wordRange);
      const value = record.exportedSymbols.get(symbol);
      if (value && value.kind === "TargetObject" && value.target) {
        return buildTargetHover(index, root, value.target, invalidationState);
      }

      const containedTargets = flattenTargetsFromValue(value);
      if (containedTargets.length) {
        const markdown = createMarkdown();
        markdown.appendMarkdown(`### $(list-flat) Pipeline object \`${symbol}\`\n\n`);
        markdown.appendMarkdown(`Contains **${containedTargets.length}** target${containedTargets.length === 1 ? "" : "s"}:\n\n`);
        markdown.appendMarkdown(containedTargets.map((containedTarget) => `- ${commandLinkForTarget(containedTarget) || `\`${containedTarget.name}\``}`).join("\n"));
        return new vscode.Hover(markdown);
      }
    }

    const listTargets = collectTargetsFromListCall(index, file, document, point);
    if (listTargets.length) {
      const markdown = createMarkdown();
      markdown.appendMarkdown(`### $(list-flat) Pipeline list\n\n`);
      markdown.appendMarkdown(`Contains **${listTargets.length}** target${listTargets.length === 1 ? "" : "s"}:\n\n`);
      markdown.appendMarkdown(listTargets.map((containedTarget) => `- ${commandLinkForTarget(containedTarget) || `\`${containedTarget.name}\``}`).join("\n"));
      return new vscode.Hover(markdown);
    }

    const generatedRegionTarget = findGeneratedRegionTargetAtPosition(index, file, point);
    if (generatedRegionTarget) {
      return buildTargetHover(index, root, generatedRegionTarget, invalidationState);
    }

    const generator = findGeneratorAtPosition(index, file, point);
    if (!generator) {
      return null;
    }

    const markdown = createMarkdown();
    markdown.appendMarkdown(`### $(symbol-array) Static \`tar_map()\` expansion\n\n`);
    appendInfoSection(markdown, "Expansion info");
    appendFieldRows(markdown, [
      {
        label: "Origin",
        value: `\`${formatLocation(root, generator.file, generator.range)}\``
      },
      {
        label: "Generated targets",
        value: `\`${generator.count}\``
      }
    ]);

    if ((generator.generatedNamesPreview || []).length) {
      markdown.appendMarkdown(`\n**Preview**\n`);
      markdown.appendMarkdown(generator.generatedNamesPreview.map((name) => {
        const generatedTarget = getHoverTargets(index).get(name);
        return `- ${commandLinkForTarget(generatedTarget) || `\`${name}\``}`;
      }).join("\n"));
    }

    return new vscode.Hover(markdown);
  }

  async provideHover(document, position, token) {
    const text = document.getText();
    try {
      const index = await getCurrentIndexForDocument(this.indexManager, document);
      if (!index) {
        return null;
      }

      const root = this.indexManager.getWorkspaceRoot(document.uri);
      const invalidationState = this.getInvalidationState(document.uri, root);
      const file = normalizeFile(document.uri.fsPath);
      return await runParserOperation(() => {
        if (!isRequestCurrent(document, text, token)) {
          return null;
        }
        return this.tryBuildHover(index, root, file, document, position, invalidationState);
      }, {
        onRetry: (error) => this.indexManager.logFailure?.("Retrying hover after parser failure", error)
      });
    } catch (error) {
      if (!isParserUnavailableError(error) && this.indexManager && typeof this.indexManager.logFailure === "function") {
        this.indexManager.logFailure("Hover provider failed", error, buildProviderParseContext(document, position, "hoverProvider"));
      }
      return null;
    }
  }
}

module.exports = {
  TargetHoverProvider
};
