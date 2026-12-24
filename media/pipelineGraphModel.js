"use strict";

// Shared by the extension host and offline browser view. Keep this module free
// of Node-only APIs so filtering and exports use exactly the same graph logic.
(() => {
  /** Keep selected targets and the union of their transitive dependencies. */
  function filterGraphUpstream(graph, targetNames = null) {
    if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges) || !Array.isArray(graph.groups)) {
      throw new TypeError("graph must contain nodes, edges, and groups arrays.");
    }
    const requestedNames = targetNames === null ? []
      : typeof targetNames === "string" ? [targetNames] : targetNames;
    if (!Array.isArray(requestedNames)
      || requestedNames.some((name) => typeof name !== "string" || !name.length)) {
      throw new TypeError("targetNames must be a nonempty target name, an array of nonempty target names, or null.");
    }
    const focusNames = [...new Set(requestedNames)];
    if (!focusNames.length) {
      return { ...graph, upstreamTargets: [], upstreamTarget: null };
    }
    const targetsByName = new Map(graph.nodes.map((node) => [node.name, node]));
    for (const name of focusNames) {
      if (!targetsByName.has(name)) {
        throw new RangeError(`Unknown target ${JSON.stringify(name)}.`);
      }
    }

    // Edges point from inputs to consumers. Traverse the reverse adjacency once;
    // the visited set handles shared inputs and even an invalid cyclic pipeline.
    const upstream = new Map(graph.nodes.map((node) => [node.id, []]));
    for (const edge of graph.edges) {
      if (!upstream.has(edge.from) || !upstream.has(edge.to)) {
        throw new TypeError("Every graph edge must connect existing node IDs.");
      }
      upstream.get(edge.to).push(edge.from);
    }
    const retainedNodes = new Set();
    const pending = focusNames.map((name) => targetsByName.get(name).id);
    while (pending.length) {
      const id = pending.pop();
      if (retainedNodes.has(id)) {
        continue;
      }
      retainedNodes.add(id);
      for (const dependency of upstream.get(id)) {
        if (!retainedNodes.has(dependency)) {
          pending.push(dependency);
        }
      }
    }

    const sourceNodes = graph.nodes.filter((node) => retainedNodes.has(node.id));
    const groupsById = new Map(graph.groups.map((group) => [group.id, group]));
    const retainedGroups = new Set();
    for (const node of sourceNodes) {
      let groupId = node.groupId;
      const ancestry = new Set();
      while (groupId !== null) {
        if (ancestry.has(groupId)) {
          throw new TypeError("Group hierarchy must not contain a cycle.");
        }
        ancestry.add(groupId);
        if (retainedGroups.has(groupId)) {
          break;
        }
        const group = groupsById.get(groupId);
        if (!group) {
          throw new TypeError(`Unknown group ${JSON.stringify(groupId)}.`);
        }
        retainedGroups.add(groupId);
        groupId = group.parentId;
      }
    }
    const sourceGroups = graph.groups.map((group, position) => ({
      ...group,
      colorIndex: Number.isInteger(group.colorIndex) && group.colorIndex >= 0 ? group.colorIndex : position
    })).filter((group) => retainedGroups.has(group.id));
    const groupIds = new Map(sourceGroups.map((group, position) => [group.id, `g${position}`]));
    const nodeIds = new Map(sourceNodes.map((node, position) => [node.id, `n${position}`]));
    const nodes = sourceNodes.map((node) => ({
      ...node,
      id: nodeIds.get(node.id),
      groupId: groupIds.get(node.groupId) || null,
      inDegree: 0,
      outDegree: 0
    }));
    const nodesById = new Map(nodes.map((node) => [node.id, node]));
    const edges = graph.edges.filter((edge) => retainedNodes.has(edge.from) && retainedNodes.has(edge.to))
      .map((edge) => ({ ...edge, from: nodeIds.get(edge.from), to: nodeIds.get(edge.to) }));
    for (const edge of edges) {
      nodesById.get(edge.from).outDegree += 1;
      nodesById.get(edge.to).inDegree += 1;
    }
    return {
      ...graph,
      upstreamTargets: focusNames,
      upstreamTarget: focusNames.length === 1 ? focusNames[0] : null,
      nodes,
      edges,
      groups: sourceGroups.map((group) => ({
        ...group,
        id: groupIds.get(group.id),
        parentId: groupIds.get(group.parentId) || null
      }))
    };
  }

  /** Quote data for a DOT string, including literal Graphviz escape sequences. */
  function quoteDot(value) {
    return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')
      .replace(/\r\n|\r|\n/g, "\\n").replace(/\t/g, "\\t")
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, " ")}"`;
  }

  function validateGraphWidth(width) {
    if (width !== null && (!Number.isSafeInteger(width) || width < 1 || width > 100000)) {
      throw new TypeError("graphWidth must be null or a whole number from 1 to 100000 pixels.");
    }
    return width;
  }

  /** Validate persistent layout choices against a complete or filtered graph. */
  function validateGraphLayout(graph, options = {}, allowMissingGroups = false) {
    if (!graph || !Array.isArray(graph.groups)) {
      throw new TypeError("graph must contain a groups array.");
    }
    if (!options || typeof options !== "object" || Array.isArray(options)) {
      throw new TypeError("Layout options must be an object.");
    }
    if (options.subpipelinesOnly !== undefined && typeof options.subpipelinesOnly !== "boolean") {
      throw new TypeError("subpipelinesOnly must be true or false.");
    }
    const direction = options.direction === undefined ? "LR" : options.direction;
    if (!["LR", "TB", "RL", "BT"].includes(direction)) {
      throw new TypeError("direction must be LR, TB, RL, or BT.");
    }
    const startGroup = options.startGroup === undefined ? null : options.startGroup;
    const endGroup = options.endGroup === undefined ? null : options.endGroup;
    const graphWidth = validateGraphWidth(options.graphWidth === undefined ? null : options.graphWidth);
    const requestedColumns = options.groupColumns === undefined ? {} : options.groupColumns;
    if (!requestedColumns || Object.prototype.toString.call(requestedColumns) !== "[object Object]") {
      throw new TypeError("groupColumns must map subpipeline keys to positive integers.");
    }
    const columnEntries = Object.entries(requestedColumns);
    if (columnEntries.some(([key, value]) => !key.length || !Number.isSafeInteger(value) || value < 1)) {
      throw new TypeError("groupColumns must map subpipeline keys to positive integers.");
    }
    const groupColumns = Object.fromEntries(columnEntries);
    for (const key of [startGroup, endGroup]) {
      if (key !== null && (typeof key !== "string" || !key.length)) {
        throw new TypeError("Subpipeline positions must be a group key or null.");
      }
    }
    const byKey = new Map(graph.groups.map((group) => [group.key || group.id, group]));
    const byId = new Map(graph.groups.map((group) => [group.id, group]));
    if (!allowMissingGroups) {
      for (const key of [startGroup, endGroup, ...columnEntries.map(([key]) => key)]) {
        if (key !== null && !byKey.has(key)) {
          throw new RangeError("The selected subpipeline is not in the current pipeline.");
        }
      }
    }
    if (startGroup !== null && startGroup === endGroup) {
      throw new RangeError("Start and end subpipelines must be different, non-nested groups.");
    }
    const first = byKey.get(startGroup);
    const last = byKey.get(endGroup);
    if (first && last) {
      for (const [group, other] of [[first, last], [last, first]]) {
        const visited = new Set();
        let current = group;
        while (current) {
          if (current.id === other.id) {
            throw new RangeError("Start and end subpipelines must be different, non-nested groups.");
          }
          if (visited.has(current.id)) {
            throw new TypeError("Group hierarchy must not contain a cycle.");
          }
          visited.add(current.id);
          current = byId.get(current.parentId);
        }
      }
    }
    const sizedGroups = new Set(columnEntries.map(([key]) => byKey.get(key)?.id).filter((id) => id !== undefined));
    for (const group of graph.groups) {
      if (!sizedGroups.has(group.id) && group !== first && group !== last) continue;
      const visited = new Set([group.id]);
      let parent = byId.get(group.parentId);
      while (parent) {
        if (visited.has(parent.id)) throw new TypeError("Group hierarchy must not contain a cycle.");
        visited.add(parent.id);
        if (sizedGroups.has(parent.id)) {
          if (sizedGroups.has(group.id)) {
            throw new RangeError("Set target columns on either a subpipeline or its nested groups, not both.");
          }
          throw new RangeError("Target columns on a containing subpipeline conflict with a positioned nested subpipeline. Set columns on the nested subpipeline instead.");
        }
        parent = byId.get(parent.parentId);
      }
    }
    return { ...options, direction, startGroup, endGroup, groupColumns, graphWidth };
  }

  /** Reflow selected subtrees into columns, keeping their nested boxes intact. */
  function buildColumnLayout(graph, groupColumns, direction, groupChildren, groupNodes, phaseByNode) {
    const selected = graph.groups.filter((group) => Object.hasOwn(groupColumns, group.key || group.id));
    if (!selected.length) return null;

    // Source order is a stable tie-breaker; dependency order avoids making a
    // vertical column point back and forth when declarations are out of order.
    const outgoing = new Map(graph.nodes.map((node) => [node.id, []]));
    const degrees = new Map(graph.nodes.map((node) => [node.id, 0]));
    for (const edge of graph.edges) {
      if (!outgoing.has(edge.from) || !outgoing.has(edge.to)) {
        throw new TypeError("Every graph edge must connect existing node IDs.");
      }
      outgoing.get(edge.from).push(edge.to);
      degrees.set(edge.to, degrees.get(edge.to) + 1);
    }
    const ready = graph.nodes.filter((node) => degrees.get(node.id) === 0).map((node) => node.id);
    const order = new Map();
    for (let position = 0; position < ready.length; position += 1) {
      const id = ready[position];
      order.set(id, order.size);
      for (const next of outgoing.get(id)) {
        degrees.set(next, degrees.get(next) - 1);
        if (degrees.get(next) === 0) ready.push(next);
      }
    }
    // Invalid cyclic pipelines still get a finite, deterministic preview.
    for (const node of graph.nodes) {
      if (!order.has(node.id)) order.set(node.id, order.size);
    }
    const firstByGroup = new Map(graph.groups.map((group) => [group.id, Infinity]));
    for (const node of graph.nodes) {
      if (node.groupId !== null) firstByGroup.set(node.groupId, Math.min(firstByGroup.get(node.groupId), order.get(node.id)));
    }
    const groupOrder = [];
    const pendingGroups = [...groupChildren.get(null)];
    while (pendingGroups.length) {
      const group = pendingGroups.pop();
      groupOrder.push(group);
      for (const child of groupChildren.get(group.id)) pendingGroups.push(child);
    }
    for (const group of groupOrder.reverse()) {
      if (group.parentId !== null) {
        firstByGroup.set(group.parentId, Math.min(firstByGroup.get(group.parentId), firstByGroup.get(group.id)));
      }
    }

    const ranks = [];
    const connections = [];
    const columns = new Map();
    const unitByNode = new Map(graph.nodes.map((node) => [node.id, node.id]));
    const horizontal = direction === "LR" || direction === "RL";
    for (const group of selected) {
      // Each child's rows form a separate band. Sharing a row across nested
      // boxes would force the boxes apart and defeat a narrow parent layout.
      const bands = [];
      const pending = [{ group }];
      while (pending.length) {
        const entry = pending.pop();
        if (entry.nodes) {
          bands.push(entry.nodes);
          continue;
        }
        const ownNodes = groupNodes.get(entry.group.id).slice().sort((a, b) => order.get(a.id) - order.get(b.id));
        const pieces = groupChildren.get(entry.group.id).map((child) => ({ group: child, first: firstByGroup.get(child.id) }));
        if (ownNodes.length) pieces.push({ nodes: ownNodes, first: order.get(ownNodes[0].id) });
        pieces.sort((a, b) => a.first - b.first);
        for (let position = pieces.length - 1; position >= 0; position -= 1) pending.push(pieces[position]);
      }
      const members = bands.flat();
      if (!members.length) continue;
      const count = Math.min(groupColumns[group.key || group.id], members.length);
      const regionRanks = [];
      if (horizontal) {
        const height = Math.ceil(members.length / count);
        for (let position = 0; position < members.length; position += height) {
          regionRanks.push(members.slice(position, position + height).map((node) => node.id));
        }
        for (let position = 1; position < regionRanks.length; position += 1) {
          connections.push([regionRanks[position - 1][0], regionRanks[position][0]]);
        }
      } else {
        const previousByColumn = new Map();
        for (const band of bands) {
          for (let position = 0; position < band.length; position += count) {
            const row = band.slice(position, position + count).map((node) => node.id);
            regionRanks.push(row);
            for (const [column, id] of row.entries()) {
              columns.set(id, `layout_column_${group.id}_${column}`);
              if (previousByColumn.has(column)) connections.push([previousByColumn.get(column), id]);
              previousByColumn.set(column, id);
            }
          }
        }
      }
      for (const rank of regionRanks) {
        ranks.push(rank);
        for (const id of rank) unitByNode.set(id, rank[0]);
      }
    }

    // Collapsing a -> outside -> b into one rank can create a ranking cycle
    // even though the dependency graph is acyclic. Find cycles on the quotient
    // graph and remove only their real-edge ranking constraints. All dependency
    // arrows remain visible; the explicit column layout takes precedence.
    const adjacency = new Map([...unitByNode.values()].map((id) => [id, []]));
    for (const [from, to] of connections) adjacency.get(unitByNode.get(from)).push(unitByNode.get(to));
    for (const edge of graph.edges) {
      const from = unitByNode.get(edge.from);
      const to = unitByNode.get(edge.to);
      if (from !== to && phaseByNode.get(edge.from) <= phaseByNode.get(edge.to)) adjacency.get(from).push(to);
    }
    const indices = new Map();
    const lowLinks = new Map();
    const stack = [];
    const onStack = new Set();
    const componentByUnit = new Map();
    let nextIndex = 0;
    let nextComponent = 0;
    const enter = (id) => {
      indices.set(id, nextIndex);
      lowLinks.set(id, nextIndex++);
      stack.push(id);
      onStack.add(id);
      return { id, neighbors: adjacency.get(id).values() };
    };
    for (const root of adjacency.keys()) {
      if (indices.has(root)) continue;
      const frames = [enter(root)];
      while (frames.length) {
        const frame = frames[frames.length - 1];
        const neighbor = frame.neighbors.next();
        if (!neighbor.done) {
          if (!indices.has(neighbor.value)) frames.push(enter(neighbor.value));
          else if (onStack.has(neighbor.value)) lowLinks.set(frame.id, Math.min(lowLinks.get(frame.id), indices.get(neighbor.value)));
          continue;
        }
        frames.pop();
        if (frames.length) {
          const parent = frames[frames.length - 1].id;
          lowLinks.set(parent, Math.min(lowLinks.get(parent), lowLinks.get(frame.id)));
        }
        if (lowLinks.get(frame.id) === indices.get(frame.id)) {
          let id;
          do {
            id = stack.pop();
            onStack.delete(id);
            componentByUnit.set(id, nextComponent);
          } while (id !== frame.id);
          nextComponent += 1;
        }
      }
    }
    const nonRankingEdges = new Set();
    for (const [position, edge] of graph.edges.entries()) {
      if (componentByUnit.get(unitByNode.get(edge.from)) === componentByUnit.get(unitByNode.get(edge.to))) {
        nonRankingEdges.add(position);
      }
    }
    return { ranks, connections, columns, nonRankingEdges };
  }

  const groupPalette = [
    // Light group fill, group border, and the richer fill of its progress sign.
    ["#EDF5FF", "#9FBDE0", "#1959A6"], ["#ECF7F0", "#9EC9AC", "#217448"],
    ["#FFF4E6", "#D6B68F", "#9B4B16"], ["#F3EEFC", "#B8A6D6", "#663D9A"],
    ["#E9F7F7", "#98C8CC", "#167482"], ["#FCEDF2", "#D7A5B9", "#A43565"]
  ];

  function groupPaletteColors(group, fallbackIndex) {
    const index = Number.isInteger(group.colorIndex) && group.colorIndex >= 0 ? group.colorIndex : fallbackIndex;
    return groupPalette[index % groupPalette.length];
  }

  /** Render the same graph data as Graphviz DOT for both the webview and export. */
  function graphNodeStatus(node) {
    return node.predictedCancellation ? "predicted_canceled" : node.status;
  }

  function graphNodeLiveStatus(node, runState, observed) {
    // Current-run evidence takes precedence over a source prediction;
    // cached colors from a previous idle run do not.
    if (node.predictedCancellation && (runState !== "running" || !observed || observed === "waiting")) return "predicted-canceled";
    if (observed) return observed;
    if (["last_error", "error", "errored"].includes(node.status)) return "error";
    if (["built", "uptodate", "completed"].includes(node.status)) return "built";
    return "";
  }

  function cancellationDescription(node) {
    const guard = { true: "Cancellation guard: statically true", false: "Cancellation guard: statically false", unknown: "Cancellation guard: requires runtime evaluation" }[node.cancelGuard];
    const predicted = node.predictedCancellation?.kind === "upstream"
      ? "Predicted canceled: depends on " + node.predictedCancellation.target
      : node.predictedCancellation ? "Predicted canceled when the guard runs" : "";
    return [guard, predicted].filter(Boolean).join("\n");
  }

  function escapeDotHtml(value) {
    return String(value).replace(/[\x00-\x1f]/g, " ").replace(/[&<>"]/g, (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
  }

  function targetErrorDescription(node, observed) {
    if (["running", "dispatched", "completed", "cached"].includes(observed)) return "";
    const errored = observed === "error" || ["last_error", "error", "errored"].includes(node.status);
    if (!errored) return "";
    return typeof node.error === "string" && node.error.trim()
      ? "Recorded error:\n" + node.error
      : "Error reported; no error text is recorded yet.";
  }

  // Condense the displayed target graph into its top-level subpipelines.
  // Nested targets belong to their containing top-level group, and ungrouped
  // targets form one explicit box. Keep cross-group edges unique.
  function buildSubpipelineOverview(graph) {
    const groups = new Map(graph.groups.map((group, index) => [group.id, { ...group, colorIndex: group.colorIndex ?? index }]));
    const ancestors = new Map();
    function topGroup(id) {
      if (id === null || id === undefined) return null;
      const seen = new Set();
      let current = id;
      while (current !== null) {
        if (ancestors.has(current)) { current = ancestors.get(current); break; }
        if (seen.has(current) || !groups.has(current)) throw new TypeError("Invalid subpipeline hierarchy.");
        seen.add(current);
        const parent = groups.get(current).parentId;
        if (parent === null) break;
        current = parent;
      }
      for (const child of seen) ancestors.set(child, current);
      return current;
    }
    const overview = new Map();
    const membership = new Map();
    for (const node of graph.nodes) {
      const id = topGroup(node.groupId);
      let box = overview.get(id);
      if (!box) {
        const group = groups.get(id);
        box = { id: "summary_" + overview.size, groupId: id, key: group?.key ?? null,
          label: group?.label ?? "Ungrouped targets", colorIndex: group?.colorIndex ?? 0,
          targets: [] };
        overview.set(id, box);
      }
      box.targets.push(node);
      membership.set(node.id, box.id);
    }
    const edges = new Map();
    for (const edge of graph.edges) {
      const from = membership.get(edge.from), to = membership.get(edge.to);
      if (!from || !to || from === to) continue;
      const key = from + "->" + to;
      if (!edges.has(key)) edges.set(key, { from, to, count: 0 });
      edges.get(key).count++;
    }
    return { boxes: [...overview.values()], edges: [...edges.values()] };
  }

  function subpipelineRunLookup(run = {}) {
    return {
      live: run.state === "running",
      completed: new Set(run.completed || []),
      skipped: new Set(run.skipped || []),
      active: new Set([...(run.active || []), ...(run.executing || []), ...(run.dispatched || [])]),
      errored: new Set(run.errored || []),
      canceled: new Set(run.canceled || [])
    };
  }

  function subpipelineProgress(box, run = {}, graphSource = "static", lookup = subpipelineRunLookup(run)) {
    const { live, completed, skipped, active, errored, canceled } = lookup;
    const progress = { total: box.targets.length, completed: 0, cached: 0, active: 0, failed: 0, canceled: 0, predicted: 0, remaining: 0 };
    for (const node of box.targets) {
      const { name, status } = node;
      if (live && active.has(name)) progress.active++;
      else if (live && errored.has(name)) progress.failed++;
      else if (live && completed.has(name)) progress.completed++;
      else if (live && skipped.has(name)) progress.cached++;
      else if (live && canceled.has(name)) progress.canceled++;
      else if (node.predictedCancellation) progress.predicted++;
      else if (!live && ["canceled", "cancelled"].includes(status)) progress.canceled++;
      else if (!live && ["last_error", "errored", "error"].includes(status)) progress.failed++;
      else if (!live && ["built", "last_warning", "completed"].includes(status)) progress.completed++;
      else if (!live && ["uptodate", "skipped", "up to date", "up_to_date"].includes(status)) progress.cached++;
    }
    // Known and predicted cancellations are not work that needs to finish.
    // Cached targets are settled, but keep them distinct from new completions.
    progress.eligible = progress.total - progress.canceled - progress.predicted;
    progress.remaining = progress.eligible - progress.completed - progress.cached;
    progress.fraction = progress.eligible ? (progress.completed + progress.cached) / progress.eligible : null;
    const digits = Math.max(1, String(progress.total).length);
    progress.label = String(progress.remaining).padStart(digits, "\u00a0") + " remaining / " + progress.total;
    progress.tooltip = [box.label, progress.remaining + " of " + progress.total + " targets remaining",
      progress.fraction === null ? "No targets to run" : Math.round(progress.fraction * 100) + "% of eligible targets ready",
      progress.completed + (live ? " completed this run" : graphSource === "network" ? " completed" : " previously built"),
      progress.cached + " up to date", progress.active ? progress.active + " active" : "",
      progress.failed ? progress.failed + " errored" : "", progress.canceled ? progress.canceled + " canceled" : "",
      progress.predicted ? progress.predicted + " predicted canceled" : "",
      !live && graphSource === "static" ? "Last recorded build preview; not a freshness check." : ""].filter(Boolean).join("\n");
    return progress;
  }

  function subpipelineColors(box, progress) {
    const [fill, outline] = box.groupId === null ? ["#ECEFF3","#AAB6C6"] : groupPaletteColors(box, box.colorIndex);
    return {
      fill: progress.predicted + progress.canceled === progress.total ? "#DDE0E4" : fill,
      stroke: progress.failed ? "#B9474C" : progress.active ? "#00825D" :
        progress.predicted + progress.canceled === progress.total ? "#9AA0A8" :
        progress.remaining === 0 && progress.completed + progress.cached > 0 ? "#278451" : outline
    };
  }

  function buildOverviewDot(graph, direction) {
    const { boxes, edges } = buildSubpipelineOverview(graph);
    const lines = ["digraph pipeline {", `  graph [rankdir=${direction}, bgcolor="transparent", nodesep=.85, ranksep=1.05, pad=".35,.65"];`,
      '  node [shape=box, style="rounded,filled", fontname="Arial", fontsize=13, fontcolor="#25334A", margin=".24,.17", penwidth=1.4];',
      '  edge [color="#7E8CA1", arrowsize=.75, penwidth=1.2];'];
    for (const box of boxes) {
      const progress = subpipelineProgress(box, {}, graph.graphSource);
      const colors = subpipelineColors(box, progress);
      const label = `<${escapeDotHtml(box.label)}<BR/><FONT FACE="Arial" POINT-SIZE="10">${escapeDotHtml(progress.label).replace(/\u00a0/g, "&#160;")}</FONT>>`;
      lines.push(`  ${box.id} [id=${quoteDot(box.id)}, label=${label}, fillcolor=${quoteDot(colors.fill)}, color=${quoteDot(colors.stroke)}, tooltip=${quoteDot(progress.tooltip)}];`);
    }
    for (const edge of edges) {
      lines.push(`  ${edge.from} -> ${edge.to} [tooltip=${quoteDot(edge.count + " target dependencies")}];`);
    }
    lines.push("}");
    return lines.join("\n") + "\n";
  }

  function buildGraphDot(graph, options = {}) {
    if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges) || !Array.isArray(graph.groups)) {
      throw new TypeError("graph must contain nodes, edges, and groups arrays.");
    }
    // A saved pin may be absent from an upstream view. Keep it dormant until
    // the complete pipeline is restored; validate full-graph choices in the UI.
    const { direction, startGroup, endGroup, groupColumns } = validateGraphLayout(graph, options, true);
    if (options.scaleNodes !== undefined && typeof options.scaleNodes !== "boolean") {
      throw new TypeError("scaleNodes must be true or false.");
    }
    if (options.subpipelinesOnly) return buildOverviewDot(graph, direction);
    const nodeIds = new Map(graph.nodes.map((node, position) => [node.id, `n${position}`]));
    const groupIds = new Map(graph.groups.map((group, position) => [group.id, `g${position}`]));
    const groupChildren = new Map([[null, []]]);
    const groupNodes = new Map([[null, []]]);
    for (const group of graph.groups) {
      groupChildren.set(group.id, []);
      groupNodes.set(group.id, []);
    }
    for (const group of graph.groups) {
      if (group.parentId !== null && !groupIds.has(group.parentId)) {
        throw new TypeError(`Group ${JSON.stringify(group.id)} has an unknown parent.`);
      }
      groupChildren.get(group.parentId).push(group);
    }
    for (const node of graph.nodes) {
      if (node.groupId !== null && !groupIds.has(node.groupId)) {
        throw new TypeError(`Node ${JSON.stringify(node.id)} has an unknown group.`);
      }
      groupNodes.get(node.groupId).push(node);
    }
    const pinnedStart = graph.groups.find((group) => (group.key || group.id) === startGroup);
    const pinnedEnd = graph.groups.find((group) => (group.key || group.id) === endGroup);
    const phaseByGroup = new Map([[null, 1]]);
    const phasesPending = groupChildren.get(null).map((group) => ({ group, phase: 1 }));
    while (phasesPending.length) {
      const { group, phase: inheritedPhase } = phasesPending.pop();
      if (phaseByGroup.has(group.id)) {
        throw new TypeError("Group hierarchy must not contain a cycle or duplicate IDs.");
      }
      const phase = group.id === pinnedStart?.id ? 0 : group.id === pinnedEnd?.id ? 2 : inheritedPhase;
      phaseByGroup.set(group.id, phase);
      for (const child of groupChildren.get(group.id)) {
        phasesPending.push({ group: child, phase });
      }
    }
    if (phaseByGroup.size - 1 !== graph.groups.length) {
      throw new TypeError("Group hierarchy must not contain a cycle or duplicate IDs.");
    }
    const phaseByNode = new Map(graph.nodes.map((node) => [node.id, phaseByGroup.get(node.groupId)]));
    const columnLayout = buildColumnLayout(graph, groupColumns, direction, groupChildren, groupNodes, phaseByNode);
    let maximumDegree = 1;
    for (const node of graph.nodes) {
      maximumDegree = Math.max(maximumDegree, node.inDegree + node.outDegree);
    }
    // The live note rises 24 points above its target. Leave at least 43
    // points between vertical neighbors, in either graph orientation.
    const horizontal = direction === "LR" || direction === "RL";
    const output = [
      "digraph targets_pipeline {",
      `  graph [rankdir=${direction}, bgcolor=\"transparent\", compound=true, newrank=true,`,
      `    fontname="Arial", nodesep=${horizontal ? "0.60" : "0.30"}, ranksep=0.70, pad="0.30,0.40"];`,
      "  node [shape=box, style=\"rounded,filled\", fontname=\"Arial\", fontsize=11,",
      "    margin=\"0.16,0.10\", height=0.42, color=\"#AAB6C6\", fontcolor=\"#25334A\", penwidth=1.0];",
      "  edge [color=\"#7E8CA1\", arrowsize=0.65, penwidth=0.95];"
    ];

    // Emit a nested cluster tree, placing each target in exactly one cluster.
    const pending = [{ parentId: null, depth: 1, close: false }];
    const emittedGroups = new Set();
    while (pending.length) {
      const entry = pending.pop();
      const indent = "  ".repeat(entry.depth);
      if (entry.close) {
        output.push(`${indent}}`);
        continue;
      }
      const group = entry.group;
      if (group) {
        if (emittedGroups.has(group.id)) {
          throw new TypeError("Group hierarchy must not contain a cycle.");
        }
        emittedGroups.add(group.id);
        const id = groupIds.get(group.id);
        const colors = groupPaletteColors(group, Number(id.slice(1)));
        output.push(`${indent}subgraph cluster_${id} {`);
        output.push(`${indent}  graph [id=${quoteDot(`group_${id}`)}, label=${quoteDot(group.label)},`);
        output.push(`${indent}    style=\"rounded,filled\", color=${quoteDot(colors[1])}, fillcolor=${quoteDot(colors[0])},`);
        output.push(`${indent}    fontcolor=\"#334155\", fontsize=14, labelloc=t, labeljust=l, margin=28, penwidth=1.2];`);
        pending.push({ depth: entry.depth, close: true });
      }
      const contentIndent = group ? `${indent}  ` : indent;
      for (const node of groupNodes.get(entry.parentId)) {
        const id = nodeIds.get(node.id);
        const degree = node.inDegree + node.outDegree;
        const scale = options.scaleNodes ? Math.sqrt(degree / maximumDegree) : 0;
        const { color, label: statusText } = targetStatusAppearance(graphNodeStatus(node), graph.graphSource);
        const tooltip = `${node.name}\n${statusText}\n${node.inDegree} upstream, ${node.outDegree} downstream`
          + (cancellationDescription(node) ? "\n" + cancellationDescription(node) : "")
          + (targetErrorDescription(node) ? "\n" + targetErrorDescription(node) : "")
          + (node.file ? `\n${node.file}:${node.line}` : "");
        // A smaller distinct text run reserves horizontal room in every
        // renderer (DOT, SVG, offline HTML, and the editor webview).
        const label = node.cancelGuard
          ? `<${escapeDotHtml(node.name)}<FONT POINT-SIZE="9" COLOR="#65717D">&#160;?</FONT>>`
          : quoteDot(node.name);
        output.push(`${contentIndent}${id} [id=${quoteDot(`node_${id}`)}, label=${label}${node.objectType ? ', margin="0.42,0.10"' : ""},`);
        const muted = node.predictedCancellation ? ', color="#9AA0A8", fontcolor="#67717D"' : "";
        output.push(`${contentIndent}  fillcolor=${quoteDot(color)}${muted}, tooltip=${quoteDot(tooltip)}, fontsize=${(11 + 4 * scale).toFixed(2)}, penwidth=${(1 + scale).toFixed(2)}];`);
      }
      const children = groupChildren.get(entry.parentId);
      for (let position = children.length - 1; position >= 0; position -= 1) {
        pending.push({ group: children[position], parentId: children[position].id, depth: group ? entry.depth + 1 : entry.depth, close: false });
      }
    }
    if (emittedGroups.size !== graph.groups.length) {
      throw new TypeError("Group hierarchy must not contain a cycle or duplicate IDs.");
    }
    for (const [position, edge] of graph.edges.entries()) {
      if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
        throw new TypeError("Every graph edge must connect existing node IDs.");
      }
      // Explicit box positions take precedence over rank suggestions from
      // conflicting dependencies. Their visible arrows retain their direction.
      const ranking = phaseByNode.get(edge.from) > phaseByNode.get(edge.to) || columnLayout?.nonRankingEdges.has(position)
        ? " [constraint=false]" : "";
      output.push(`  ${nodeIds.get(edge.from)} -> ${nodeIds.get(edge.to)}${ranking};`);
    }

    if (columnLayout) {
      for (const rank of columnLayout.ranks) {
        output.push(`  { rank=same; ${rank.map((id) => nodeIds.get(id)).join("; ")}; }`);
      }
      for (const [id, column] of columnLayout.columns) {
        output.push(`  ${nodeIds.get(id)} [group=${quoteDot(column)}];`);
      }
      for (const [from, to] of columnLayout.connections) {
        output.push(`  ${nodeIds.get(from)} -> ${nodeIds.get(to)} [style=invis, weight=1000];`);
      }
    }

    // Invisible boundary nodes separate every target in a pinned subtree from
    // all other targets, without flattening the subtree's internal DAG ranks.
    // Two linear-size fans avoid generating every pair of cross-group edges.
    for (const [phase, boundary] of [[0, "layout_start_boundary"], [2, "layout_end_boundary"]]) {
      if (!graph.nodes.some((node) => phaseByNode.get(node.id) === phase)
        || !graph.nodes.some((node) => phaseByNode.get(node.id) !== phase)) {
        continue;
      }
      output.push(`  ${boundary} [shape=point, width=0, height=0, fixedsize=true, label="", style=invis];`);
      for (const node of graph.nodes) {
        const inGroup = phaseByNode.get(node.id) === phase;
        const before = phase === 0 ? inGroup : !inGroup;
        const id = nodeIds.get(node.id);
        output.push(`  ${before ? id : boundary} -> ${before ? boundary : id} [style=invis, weight=100, minlen=1];`);
      }
    }

    output.push("}");
    return output.join("\n");
  }

  /** Measure pipeline content, excluding invisible layout helpers and padding. */
  function measureGraphWidth(layout) {
    let left = Infinity;
    let right = -Infinity;
    let firstCenter = Infinity;
    let lastCenter = -Infinity;
    for (const object of layout.objects || []) {
      if (/^node_n\d+$/.test(object.id)) {
        const center = Number(object.pos.split(",")[0]);
        const halfWidth = Number(object.width) * 36;
        left = Math.min(left, center - halfWidth);
        right = Math.max(right, center + halfWidth);
        firstCenter = Math.min(firstCenter, center);
        lastCenter = Math.max(lastCenter, center);
      } else if (/^group_g\d+$/.test(object.id)) {
        const box = object.bb.split(",").map(Number);
        left = Math.min(left, box[0]);
        right = Math.max(right, box[2]);
      }
    }
    // DOT positions and cluster bounds are points; the control uses CSS pixels.
    return {
      width: Number.isFinite(left) && Number.isFinite(right) ? (right - left) * 4 / 3 : 0,
      span: Number.isFinite(firstCenter) && Number.isFinite(lastCenter) ? (lastCenter - firstCenter) * 4 / 3 : 0
    };
  }

  /** Expand horizontal spacing with a bounded number of measured DOT layouts. */
  function renderGraphLayout(viz, dot, graphWidth = null) {
    validateGraphWidth(graphWidth);
    if (graphWidth === null) {
      return { dot, svg: viz.renderString(dot, { engine: "dot", format: "svg" }), widthInfo: null };
    }
    const naturalLayout = JSON.parse(viz.renderString(dot, { engine: "dot", format: "json" }));
    const natural = measureGraphWidth(naturalLayout);
    const tolerance = Math.max(2, graphWidth * 0.02);
    let best = { dot, ...natural };
    let reason = graphWidth < natural.width - tolerance ? "natural-minimum" : null;
    if (graphWidth > natural.width + tolerance) {
      if (natural.span < 0.5) {
        reason = "no-horizontal-room";
      } else {
        const horizontal = naturalLayout.rankdir === "LR" || naturalLayout.rankdir === "RL";
        const attribute = horizontal ? "ranksep" : "nodesep";
        const baseSpacing = Number.parseFloat(naturalLayout[attribute]) || (horizontal ? 0.7 : 0.3);
        const maximumSpacing = Math.max(baseSpacing, graphWidth / 96);
        let spacing = Math.min(maximumSpacing, Math.max(baseSpacing + 0.05, baseSpacing * graphWidth / natural.width));
        const attempted = new Set();
        // One natural layout and at most three candidates, followed by the SVG
        // render. The final DOT records ordinary spacing attributes, so exporting
        // and rendering it elsewhere reproduces the same positions and fonts.
        for (let pass = 0; pass < 3; pass += 1) {
          const value = spacing.toFixed(6);
          if (attempted.has(value)) break;
          attempted.add(value);
          const pattern = new RegExp(`\\b${attribute}\\s*=\\s*(?:"[^"]*"|[^,;\\]\\s]+)`);
          const candidateDot = pattern.test(dot) ? dot.replace(pattern, `${attribute}=${value}`)
            : `${dot.slice(0, dot.lastIndexOf("}"))}\n  graph [${attribute}=${value}];\n}`;
          const candidate = measureGraphWidth(JSON.parse(viz.renderString(candidateDot, { engine: "dot", format: "json" })));
          if (candidate.span > natural.span + 0.5 && candidate.width >= natural.width
            && Math.abs(candidate.width - graphWidth) <= Math.abs(best.width - graphWidth)) {
            best = { dot: candidateDot, ...candidate };
          }
          if (Math.abs(best.width - graphWidth) <= tolerance) break;
          const growth = candidate.width - natural.width;
          const estimate = growth > 0.5
            ? baseSpacing + (graphWidth - natural.width) * (spacing - baseSpacing) / growth
            : Math.max(spacing * 2, spacing + 0.5);
          spacing = Math.min(maximumSpacing, Math.max(baseSpacing + 0.01, estimate));
        }
        if (Math.abs(best.width - graphWidth) > tolerance) {
          reason = best.span <= natural.span + 0.5 ? "no-horizontal-room" : "layout-limit";
        }
      }
    }
    return {
      dot: best.dot,
      svg: viz.renderString(best.dot, { engine: "dot", format: "svg" }),
      widthInfo: {
        requested: graphWidth,
        natural: Math.round(natural.width * 100) / 100,
        actual: Math.round(best.width * 100) / 100,
        limited: reason !== null,
        reason
      }
    };
  }

  function graphRunCounts(graph, run) {
    const active = new Set([...(run.active || []), ...(run.executing || []), ...(run.dispatched || [])]);
    const errors = new Set(run.errored);
    const finished = new Set(run.completed);
    const skipped = new Set(run.skipped);
    let completed = 0, cached = 0, failed = 0;
    if (run.state === "running") for (const { name } of graph.nodes) {
      if (errors.has(name)) failed++;
      else if (!active.has(name)) {
        if (finished.has(name)) completed++;
        else if (skipped.has(name)) cached++;
      }
    }
    const settled = completed + cached;
    return { completed, cached, failed, settled, outstanding: graph.nodes.length - settled,
      hasRunData: !!(settled || failed || active.size) };
  }

  function graphRunStyles(graph, run) {
    const active = new Set();
    const waiting = new Set();
    const states = new Map();
    const live = run.state === "running";
    const dispatched = new Set(live ? run.dispatched : []);
    const executing = new Set(live ? run.executing || run.active : []);
    const doneNames = new Set(run.state === "unknown" ? [] : run.done);
    const errored = new Set(run.state === "unknown" ? [] : run.errored);
    const completed = new Set(run.state === "unknown" ? [] : run.completed);
    const skipped = new Set(live ? run.skipped : []);
    const done = new Set();
    const stale = new Set();
    const downstream = new Map(graph.nodes.map((node) => [node.id, []]));
    const incoming = new Map(graph.nodes.map((node) => [node.id, []]));
    const nodesById = new Map(graph.nodes.map((node) => [node.id, node]));
    for (const edge of graph.edges) {
      downstream.get(edge.from)?.push(edge.to);
      incoming.get(edge.to)?.push(edge.from);
    }
    // During a live build, a cached green node is not evidence that this
    // invocation has completed or skipped that dependency.
    const reported = live || (run.state === "idle" && doneNames.size > 0);
    const haveRunEvidence = reported && (dispatched.size || executing.size || doneNames.size || errored.size);
    const blocked = new Set();
    if (haveRunEvidence) {
      for (const node of graph.nodes) {
        if (incoming.get(node.id).some((id) => !doneNames.has(nodesById.get(id)?.name)))
          blocked.add(node.id);
      }
      for (const id of blocked) {
        for (const child of downstream.get(id) || []) blocked.add(child);
      }
    }
    for (const node of graph.nodes) {
      if (errored.has(node.name)) states.set(node.id, "error");
      else if (blocked.has(node.id) && (!doneNames.has(node.name) || executing.has(node.name) || dispatched.has(node.name))) {
        states.set(node.id, "waiting");
        stale.add(node.id);
      } else if (executing.has(node.name)) {
        states.set(node.id, "running");
        active.add(node.id);
      } else if (dispatched.has(node.name)) {
        states.set(node.id, "dispatched");
        active.add(node.id);
      } else if (doneNames.has(node.name)) {
        done.add(node.id);
        if (completed.has(node.name) && !["last_warning", "warning"].includes(node.status))
          states.set(node.id, live ? "completed" : "built");
        else if (skipped.has(node.name)) states.set(node.id, "cached");
      } else if (node.status === "outdated") stale.add(node.id);
    }
    if (!live) return { active, waiting, states };
    for (const id of active) stale.add(id);
    for (const id of stale) {
      for (const child of downstream.get(id) || []) {
        if (!done.has(child)) stale.add(child);
      }
    }
    for (const edge of graph.edges) {
      if (!done.has(edge.from) && !done.has(edge.to) && !active.has(edge.to)
          && (stale.has(edge.from) || stale.has(edge.to))) {
        waiting.add(`${edge.from}->${edge.to}`);
      }
    }
    return { active, waiting, states };
  }

  const statusColors = {
    last_error: "#FADAD5", errored: "#FADAD5", error: "#FADAD5",
    last_warning: "#FFF0BD", warning: "#FFF0BD",
    canceled: "#E4E7ED", cancelled: "#E4E7ED", predicted_canceled: "#DDE0E4",
    built: "#DCF0E2", uptodate: "#DCF0E2", completed: "#DCF0E2",
    unbuilt: "#E5EAF8", outdated: "#FBE4C5", missing: "#FBE4C5",
    started: "#DCF0E2", running: "#DCF0E2", queued: "#E9DFF8",
    dispatched: "#F8E8A6", skipped: "#ECEFF3", unknown: "#ECEFF3"
  };
  const statusLabels = {
    last_error: "Last build: error", last_warning: "Last build: warning",
    built: "Previously built", unbuilt: "No recorded build", canceled: "Last run: canceled",
    predicted_canceled: "Predicted canceled"
  };

  function targetStatusAppearance(status = "unknown", source) {
    return {
      color: Object.hasOwn(statusColors, status) ? statusColors[status] : statusColors.unknown,
      label: source === "static" && Object.hasOwn(statusLabels, status) ? statusLabels[status] : status
    };
  }

  const api = { targetErrorDescription, buildSubpipelineOverview, subpipelineRunLookup, subpipelineProgress, subpipelineColors, graphNodeStatus, graphNodeLiveStatus, cancellationDescription, groupPaletteColors, buildGraphDot, graphRunCounts, graphRunStyles, targetStatusAppearance, filterGraphUpstream, validateGraphLayout, renderGraphLayout };
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    globalThis.TarboristGraphModel = api;
  }
})();
