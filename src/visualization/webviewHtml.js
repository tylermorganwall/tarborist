"use strict";

// Render only SVG produced by our DOT renderer. Pipeline metadata is kept in
// inert JSON and read with textContent so names and commands cannot become HTML.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

function getPipelineGraphHtml({
  graph,
  viewGraph = graph,
  svg,
  nonce,
  scriptUri,
  modelScriptUri,
  styleUri,
  cspSource = "",
  scriptText,
  modelScriptText,
  styleText,
  dot = "",
  renderOptions = {},
  widthInfo = null,
  layoutWorkerText,
  liveRefresh = false,
  viewRevision = 0,
  canRecordTypes = false
}) {
  const payload = JSON.stringify({ graph, viewGraph, dot, renderOptions, widthInfo, layoutWorkerText, liveRefresh, viewRevision })
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  const escapedNonce = escapeHtml(nonce);
  const policy = [
    "default-src 'none'",
    `img-src ${cspSource} data:`,
    `style-src ${cspSource} 'nonce-${nonce}'`,
    `script-src ${cspSource} 'nonce-${nonce}'${layoutWorkerText ? " 'wasm-unsafe-eval'" : ""}`,
    `worker-src ${layoutWorkerText ? "blob:" : "'none'"}`,
    `font-src ${cspSource || "'none'"}`,
    "connect-src 'none'",
    "base-uri 'none'",
    "form-action 'none'"
  ].join("; ");
  const stylesheet = typeof styleText === "string"
    ? `<style nonce="${escapedNonce}">${styleText.replace(/<\/style/gi, "<\\/style")}</style>`
    : `<link rel="stylesheet" href="${escapeHtml(styleUri)}" nonce="${escapedNonce}">`;
  const script = typeof scriptText === "string"
    ? `<script nonce="${escapedNonce}">${scriptText.replace(/<\/script/gi, "<\\/script")}</script>`
    : `<script src="${escapeHtml(scriptUri)}" nonce="${escapedNonce}"></script>`;
  const modelScript = typeof modelScriptText === "string"
    ? `<script nonce="${escapedNonce}">${modelScriptText.replace(/<\/script/gi, "<\\/script")}</script>`
    : modelScriptUri ? `<script src="${escapeHtml(modelScriptUri)}" nonce="${escapedNonce}"></script>` : "";
  const svgMarkup = String(svg).replace(/<\?xml[^>]*\?>\s*/i, "")
    .replace(/<!DOCTYPE[^>]*>\s*/i, "");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${escapeHtml(policy)}">
  <title>tarborist | Pipeline graph</title>
  ${stylesheet}
</head>
<body>
  <header class="page-header">
    <div class="heading">
      <div class="eyebrow">TARBORIST <span class="mode-badge" id="graph-mode">PIPELINE</span></div>
      <h1>Pipeline graph</h1>
    </div>
    <div class="header-actions" aria-label="Graph actions">
      <button id="flow-animation" type="button" aria-pressed="true" title="Show moving dots along dependency edges">Flow dots</button>
      <button id="live-refresh" type="button" hidden aria-pressed="false" title="Rescan this pipeline every 10 seconds without running targets">Live refresh</button>
      <button id="subpipelines-only" type="button" aria-pressed="${Boolean(renderOptions.subpipelinesOnly)}" title="Collapse the graph to subpipelines and their dependencies">Subpipelines only</button>
      ${canRecordTypes ? '<button id="record-types" type="button" title="Read selected stored targets in Positron to record their types">Record types</button>' : ""}
      <button id="refresh" type="button" title="Rebuild the graph from the current pipeline">Refresh</button>
      <button id="export-dot" type="button" title="Export Graphviz source">Export DOT</button>
      <button id="export-svg" class="primary-button" type="button" title="Export a vector image">Export SVG</button>
    </div>
  </header>
  <details id="analysis-notice" class="analysis-notice" hidden>
    <summary id="analysis-title">Partial static analysis</summary>
    <p id="analysis-description"></p>
    <ul id="diagnostics-list"></ul>
  </details>
  <main id="pipeline-workspace" class="workspace">
    <div id="pipeline-run" class="pipeline-run">
      <span id="pipeline-run-label" role="status" aria-live="polite">Snapshot</span>
      <progress id="pipeline-run-meter" max="1" value="0" aria-describedby="pipeline-run-counts" hidden></progress>
      <span id="pipeline-run-counts" hidden></span>
    </div>
    <section class="graph-panel" aria-label="Grouped dependency graph">
      <div class="graph-toolbar">
        <label class="search-label" for="target-search">Find target
          <input id="target-search" type="search" placeholder="Search by target name" autocomplete="off" spellcheck="false">
        </label>
        <label class="group-label" for="group-filter">Subpipeline
          <select id="group-filter"><option value="">All subpipelines</option></select>
        </label>
        <div class="appearance-actions">
          <details id="graph-appearance" class="graph-appearance">
            <summary>Graph appearance</summary>
            <div class="appearance-options" id="appearance-options" role="group" aria-label="Graph appearance">
              <label for="flow-direction">Flow
                <select id="flow-direction">
                  <option value="LR">Left to right</option>
                  <option value="TB">Top to bottom</option>
                  <option value="RL">Right to left</option>
                  <option value="BT">Bottom to top</option>
                </select>
              </label>
              <div class="zoom-controls" aria-label="Graph zoom">
                <span>Zoom</span>
                <button id="zoom-out" type="button" aria-label="Zoom out" title="Zoom out (-)">−</button>
                <output id="zoom-level" aria-label="Zoom level">100%</output>
                <button id="zoom-in" type="button" aria-label="Zoom in" title="Zoom in (+)">+</button>
                <button id="fit-graph" type="button" title="Fit the whole graph (0)">Fit</button>
              </div>
              <label id="follow-activity-option" class="follow-activity-option" for="follow-activity" hidden>
                <input id="follow-activity" type="checkbox"> Follow active targets
              </label>
              <label for="graph-width">Target graph width (px)
                <input id="graph-width" type="number" min="1" max="100000" step="1" placeholder="Automatic" aria-describedby="graph-width-help graph-width-result">
              </label>
              <div class="appearance-buttons">
                <button id="apply-graph-width" type="button">Apply</button>
                <button id="clear-graph-width" type="button" title="Use automatic graph width">Clear width</button>
              </div>
              <p id="graph-width-result" role="status" hidden></p>
              <p id="layout-summary" hidden></p>
              <div class="appearance-buttons">
                <button id="clear-pins" type="button" hidden>Clear all pins</button>
                <button id="reset-layout" type="button" title="Restore left-to-right flow and remove all pins and width settings">Reset layout</button>
              </div>
            </div>
          </details>
          <button id="open-graph-help" class="graph-help-button" type="button" aria-label="Graph help" aria-haspopup="dialog" aria-controls="graph-help" title="Graph help">?</button>
        </div>
      </div>
      <div id="upstream-banner" class="upstream-banner" hidden>
        <div><strong id="upstream-focus"></strong><span id="upstream-summary"></span></div>
        <button id="show-all" type="button">Show all</button>
      </div>
      <p id="pipeline-progress-summary" class="graph-status pipeline-progress-summary" role="status" aria-live="polite" hidden></p>
      <p id="graph-status" class="graph-status" role="status" aria-live="polite" hidden></p>
      <div class="graph-stage">
        <div id="graph-viewport" class="graph-viewport" tabindex="0" aria-label="Pipeline graph. Drag the background or hold Space and drag from a target to pan. Scroll to zoom. Shift-click to select multiple targets. Right-click a target to open its definition. Select a subpipeline box to set its position and width.">
          ${svgMarkup}
          <div id="empty-graph" class="empty-graph" role="status"${viewGraph.nodes.length ? " hidden" : ""}>Empty pipeline</div>
        </div>
      </div>
      <div id="graph-legend" class="graph-legend" aria-label="Target status legend" hidden></div>
      <div class="graph-footer">
        <span id="pipeline-summary"></span>
        <span id="filter-summary" role="status" aria-live="polite" hidden></span>
      </div>
    </section>
    <aside class="inspector" aria-label="Graph inspector">
      <div class="inspector-content">
        <div class="inspector-heading">
          <span class="eyebrow" id="inspector-title">TARGET INSPECTOR</span>
          <button id="clear-selection" class="text-button" type="button" hidden>Clear selection</button>
          <button id="back-to-targets" class="text-button" type="button" hidden>Back to targets</button>
        </div>
        <div id="inspector-empty" class="inspector-empty">
          <p>Select a target or subpipeline.</p>
        </div>
        <div id="group-details" hidden>
          <div class="target-heading"><h2 id="selected-group-name"></h2><span id="selected-group-visibility" class="status-badge"></span></div>
          <p id="target-description" class="target-description" hidden></p>
          <p id="target-output-class" class="target-output-class" hidden></p>
          <p id="target-class-warning" class="target-output-class" hidden></p>
          <p id="selected-group-count" class="group-description"></p>
          <dl class="target-facts">
            <dt>Source</dt><dd id="selected-group-location" class="source-location"></dd>
            <dt>Position</dt><dd id="selected-group-pin"></dd>
          </dl>
          <div class="target-actions">
            <button id="pin-start" type="button">Pin left</button>
            <button id="pin-end" type="button">Pin right</button>
            <button id="clear-group-pin" type="button">Clear pin</button>
          </div>
          <section class="group-width-section" aria-labelledby="group-width-title">
            <h3 id="group-width-title">Box width</h3>
            <label for="group-columns">Target columns
              <input id="group-columns" type="number" min="1" step="1" placeholder="Automatic" aria-describedby="group-width-help">
            </label>
            <div class="target-actions">
              <button id="apply-group-width" type="button">Apply width</button>
              <button id="clear-group-width" type="button">Clear width</button>
            </div>
          </section>
        </div>
        <div id="target-details" hidden>
          <section class="selection-summary" aria-label="Selected targets">
            <strong id="selection-count" role="status" aria-live="polite"></strong>
            <ul id="selected-targets"></ul>
            <button id="upstream-only" class="primary-button" type="button" title="Keep all selected targets and the union of their transitive dependencies">Upstream only</button>
          </section>
          <div class="target-heading"><h2 id="target-name"></h2><span id="target-status" class="status-badge"></span></div>
          <p id="target-cancellation" class="target-cancellation" hidden></p>
          <pre id="target-error" class="target-error" hidden></pre>
          <dl class="target-facts">
            <dt>Subpipeline</dt><dd id="target-group"></dd>
            <dt>Source</dt><dd id="target-location" class="source-location"></dd>
            <dt>Definition</dt><dd id="target-origin"></dd>
          </dl>
          <div class="target-actions">
            <button id="open-source" class="source-button" type="button">Open source</button>
          </div>
          <div class="degree-summary">
            <div><strong id="upstream-count">0</strong><span>dependencies</span></div>
            <div><strong id="downstream-count">0</strong><span>dependents</span></div>
          </div>
          <section class="command-section"><h3>Command</h3><pre><code id="target-command"></code></pre></section>
          <section class="neighbors-section"><h3>Direct dependencies</h3><ul id="upstream-list"></ul></section>
          <section class="neighbors-section"><h3>Direct dependents</h3><ul id="downstream-list"></ul></section>
        </div>
      </div>
      <section id="command-activity" class="command-activity" data-idle="true" aria-label="Current goal">
        <div id="command-head" class="command-heading">
          <div id="command-turn-badge" class="command-turn-badge" aria-hidden="true" hidden>
            <span id="command-turn-icon"></span><span id="command-turn-text"></span>
          </div>
          <span id="command-turn-announcement" class="command-accessible" role="status" aria-live="polite"></span>
          <div id="command-bar" role="button" tabindex="0" aria-expanded="true" aria-controls="command-body">
            <span id="command-number">Goal —</span>
          </div>
          <div id="command-navigation" class="command-navigation" role="group" aria-label="Goal history" hidden>
            <button id="command-prev" type="button" title="Previous goal" aria-label="Previous goal" disabled>‹</button>
            <button id="command-next" type="button" title="Next goal" aria-label="Next goal" disabled>›</button>
          </div>
        </div>
        <div id="command-body" class="command-body">
          <div class="command-section" id="command-goal-section">
            <canvas id="command-goal-canvas" class="command-canvas" aria-hidden="true"></canvas>
            <div id="command-goal-marquee" class="command-marquee" aria-hidden="true" hidden><span></span></div>
          </div>
          <div class="command-section command-effects-box" id="command-effects-section" hidden>
            <div class="command-effect-title" aria-hidden="true">Effect</div>
            <canvas id="command-effects-canvas" class="command-canvas" aria-hidden="true"></canvas>
            <div id="command-effects-marquee" class="command-marquee" aria-hidden="true" hidden><span></span></div>
          </div>
          <dl id="command-accessible" class="command-accessible" aria-live="polite">
            <dt id="command-goal-label">Goal</dt><dd id="command-goal">Awaiting a goal.</dd>
            <dt id="command-effects-label" hidden>Effect</dt><dd id="command-effects" hidden></dd>
          </dl>
        </div>
      </section>
    </aside>
  </main>
  <dialog id="graph-help" class="graph-help" aria-labelledby="graph-help-title">
    <div class="graph-help-heading">
      <h2 id="graph-help-title">Graph help</h2>
      <button id="close-graph-help" type="button" aria-label="Close graph help" autofocus>×</button>
    </div>
    <section>
      <h3>Reading the graph</h3>
      <p id="analysis-note"></p>
      <p>A small ? marks a <code>tar_cancel()</code> guard. Gray predicted-canceled boxes are targets with a statically true guard and their downstream dependencies. These are source-based predictions, not observed executions; unresolved guards retain normal colors.</p>
      <p>Arrows point from an input to the target that depends on it. Yellow stripes show a dispatch, which may still be waiting for a worker. Green shows a reported start or completion; red shows a recorded error. The newest targets versions generally report dispatch and completion without a separate start event.</p>
    </section>
    <section>
      <h3>Navigation and selection</h3>
      <p>Drag the background or hold Space and drag from a target to pan. Scroll to zoom. When the graph has focus, use +, −, or 0 to zoom in, zoom out, or fit.</p>
      <p>Subpipelines only, next to Live refresh, collapses each top-level subpipeline into a box with its remaining target count and links between dependent groups. Ungrouped targets receive their own box. Turn it off to restore the detailed graph and your layout choices.</p>
      <p>Follow active targets in Graph appearance frames dispatched and running targets, plus any highlighted target reads. Manual panning, zooming or Fit pauses following until the shown activity changes. Reduced motion skips the animation.</p>
      <p>Shift-click to add or remove targets. Upstream only keeps the selection and all its dependencies. Exports use the displayed graph.</p>
      <p>Right-click a target to open its definition. With a target focused, press Shift+F10 for the same menu.</p>
      <p id="source-navigation-help" hidden>Opening source from a snapshot requires the matching project open in Positron and an updated tarborist extension. Your browser may ask to open Positron.</p>
    </section>
    <section>
      <h3>Layout</h3>
      <p id="graph-width-help">Width of targets and boxes, in CSS pixels. Adds spacing without shrinking labels; export margins can make the canvas wider.</p>
      <p>Click a subpipeline box or label to pin its position or change its width. Choose one box for each end of the flow. Pins apply to the whole box, including nested subpipelines.</p>
      <p id="group-width-help">Target columns limits how many columns fit inside a subpipeline. Use 1 for a narrow, tall box or leave it blank for Automatic. Labels set the minimum width. Hidden subpipelines keep their pins and width settings.</p>
    </section>
  </dialog>
  <div id="target-context-menu" class="target-context-menu" role="menu" aria-label="Target actions" hidden>
    <div id="context-target-name" class="context-target-name" aria-hidden="true"></div>
    <button id="context-open-source" type="button" role="menuitem" tabindex="-1" aria-describedby="context-source-note">Open definition in Positron</button>
    <p id="context-source-note" class="context-source-note" role="presentation"></p>
  </div>
  <script id="pipeline-data" type="application/json" nonce="${escapedNonce}">${payload}</script>
  ${modelScript}
  ${script}
</body>
</html>`;
}

module.exports = { getPipelineGraphHtml };
