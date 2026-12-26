"use strict";

const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const test = require("node:test");

const { buildStaticWorkspaceIndex } = require("../../src/index/pipelineResolver");
const { ensureParserReady } = require("../../src/parser/treeSitter");

const vscode = {
  Uri: { file: (fsPath) => ({ scheme: "file", fsPath }) },
  window: {}
};

function loadProvider() {
  const originalLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === "vscode") return vscode;
    return originalLoad.call(this, request, parent, isMain);
  };
  try {
    return require("../../src/providers/consoleLinkProvider");
  } finally {
    Module._load = originalLoad;
  }
}

const { registerConsoleLinkProvider } = loadProvider();

function fixture(name) {
  return buildStaticWorkspaceIndex({
    workspaceRoot: path.resolve(__dirname, "..", "fixtures", name),
    readFile: (file) => fs.readFileSync(file, "utf8")
  });
}

function pipeline(folder, names = ["result"]) {
  const workspaceRoot = path.resolve(folder);
  const file = path.join(workspaceRoot, "_targets_daily.R");
  return {
    workspaceRoot,
    targets: new Map(names.map((name) => [name, {
      name, file, nameRange: { start: { line: 0, character: 0 } }
    }]))
  };
}

function consoleHost(...pipelines) {
  vscode.window.activeTextEditor = undefined;
  const context = { subscriptions: [] };
  const events = new EventEmitter();
  const listen = (name) => (callback) => {
    events.on(name, callback);
    return { dispose: () => events.off(name, callback) };
  };
  const manager = {
    indices: new Map(pipelines.map((index) => [index.workspaceRoot, index])),
    dirtyRoots: new Set(),
    getPipelineRootForUri(uri, options) {
      assert.equal(options.requireUnique, true);
      return path.dirname(uri.fsPath);
    },
    isIndexCurrent: (index) => !index.stale && !index.unsaved,
    onDidRefresh: listen("refresh"),
    onDidRemove: listen("remove")
  };
  const registrations = [];
  const window = {
    registerConsoleLinkProvider(language, provider) {
      assert.equal(language, "r");
      const registration = { provider, disposed: false, dispose() { this.disposed = true; } };
      registrations.push(registration);
      return registration;
    }
  };
  registerConsoleLinkProvider(context, manager, { window });
  function links(line, sessionId = "one", languageId = "r", token = {}) {
    const registration = registrations.at(-1);
    assert.equal(registration.disposed, false);
    return registration.provider.provideConsoleLinks({ line, sessionId, languageId }, token);
  }
  return { context, events, links, manager, registrations };
}

test.before(() => ensureParserReady());

test("VS Code and Positron without the console API need no registration", () => {
  const context = { subscriptions: [] };
  for (const api of [undefined, {}, { window: {} }]) {
    registerConsoleLinkProvider(context, {}, api);
  }
  assert.deepEqual(context.subscriptions, []);
});

test("an incompatible registration is logged without blocking editor activation", () => {
  const context = { subscriptions: [] };
  const failures = [];
  const manager = { logFailure: (_message, error) => failures.push(error) };
  const failure = new Error("registration unavailable");
  const window = { registerConsoleLinkProvider() { throw failure; } };
  registerConsoleLinkProvider(context, manager, { window });
  assert.deepEqual(failures, [failure]);
  assert.deepEqual(context.subscriptions, []);
});

test("R console links use UTF-16 spans and one-based locations in sourced files", () => {
  const index = fixture("sourced");
  const { links } = consoleHost(index);
  const target = vscode.Uri.file(path.join(index.workspaceRoot, "part.R"));
  assert.deepEqual(links("\u{1f680} a, b (a)"), [
    { startIndex: 3, length: 1, target, line: 2, column: 14, tooltip: "Open target a" },
    { startIndex: 6, length: 1, target, line: 3, column: 14, tooltip: "Open target b" },
    { startIndex: 9, length: 1, target, line: 2, column: 14, tooltip: "Open target a" }
  ]);
});

test("generated names, including filtered targets, open the tar_map call", () => {
  const index = fixture("tar_map_subset");
  const { links } = consoleHost(index);
  assert.equal(index.targets.has("fit_penguins_gentoo"), false);
  const results = links("fit_penguins_gentoo, summary_fit");
  assert.deepEqual(results.map(({ target, line, column }) => [target.fsPath, line, column]), [
    [index.rootFile, 1, 19],
    [index.rootFile, 14, 14]
  ]);
});

test("matches whole, case-sensitive names and prefers the longest literal at a position", () => {
  const index = pipeline("A + 50% #1", ["fit", "fit.a", "fit_a", "fit+a", "fit+a[1]", "r\u00e9sum\u00e9", "\u{10400}"]);
  const { links } = consoleHost(index);
  const line = "FIT outfit fit2 fit_aa fit.a.b \u00e9fit fit\u03b2 fit.a fit_a 'fit+a[1]' r\u00e9sum\u00e9 \u{10400} fit";
  const results = links(line);
  assert.deepEqual(results.map(({ startIndex, length }) => line.slice(startIndex, startIndex + length)),
    ["fit.a", "fit_a", "fit+a[1]", "r\u00e9sum\u00e9", "\u{10400}", "fit"]);
  assert.equal(results[0].target.fsPath, path.join(index.workspaceRoot, "_targets_daily.R"));
});

test("empty, non-R, and canceled requests never look up a pipeline", () => {
  const { links, manager } = consoleHost(pipeline("first"));
  manager.indices.get = () => assert.fail("unexpected index lookup");
  assert.deepEqual(links(""), []);
  assert.deepEqual(links("result", "one", "python"), []);
  assert.deepEqual(links("result", "one", "r", { isCancellationRequested: true }), []);
});

test("unmatched output avoids buffer comparisons and repeated scans of the target list", () => {
  const index = pipeline("first");
  const { links, manager } = consoleHost(index);
  manager.isIndexCurrent = () => assert.fail("unexpected buffer comparison");
  assert.deepEqual(links("starting pipeline"), []);
  index.targets.keys = () => assert.fail("unexpected rescan of target names");
  assert.deepEqual(links("running 100 targets"), []);
});

test("sessions remember their first match across editor switches and forget removed roots", () => {
  const first = pipeline("first");
  const second = pipeline("second");
  const { links, events, manager } = consoleHost(first, second);
  const firstFile = first.targets.get("result").file;
  const secondFile = second.targets.get("result").file;
  assert.deepEqual(links("result"), []);
  vscode.window.activeTextEditor = { document: { uri: vscode.Uri.file(firstFile) } };
  assert.equal(links("result")[0].target.fsPath, firstFile);
  assert.deepEqual(links("unrelated", "two"), []);
  vscode.window.activeTextEditor = { document: { uri: vscode.Uri.file(secondFile) } };
  assert.equal(links("result", "two")[0].target.fsPath, secondFile);
  assert.equal(links("result")[0].target.fsPath, firstFile);
  manager.indices.delete(first.workspaceRoot);
  events.emit("remove", { root: first.workspaceRoot });
  assert.equal(links("result")[0].target.fsPath, secondFile);
});

test("unavailable indexes and invalid locations yield no links", () => {
  const index = pipeline("first", ["bad", "missing", "result"]);
  const { links, manager } = consoleHost(index);
  index.stale = true;
  assert.deepEqual(links("result"), []);
  index.stale = false;
  index.unsaved = true;
  assert.deepEqual(links("result"), []);
  index.unsaved = false;
  manager.dirtyRoots.add(index.workspaceRoot);
  assert.deepEqual(links("result"), []);
  manager.dirtyRoots.clear();
  index.targets.get("bad").file = "command:foo";
  delete index.targets.get("missing").nameRange;
  assert.deepEqual(links("bad missing result").map((link) => link.tooltip), ["Open target result"]);
});

test("source refresh invalidates cached console lines and disposal unregisters the current provider", () => {
  const index = pipeline("project");
  const { links, context, registrations, manager, events } = consoleHost(index);
  assert.equal(links("result")[0].line, 1);
  events.emit("refresh", { root: index.workspaceRoot, metadataOnly: true });
  assert.equal(registrations.length, 1);
  const updated = pipeline("project");
  updated.targets.get("result").nameRange.start.line = 9;
  manager.indices.set(index.workspaceRoot, updated);
  events.emit("refresh", { root: index.workspaceRoot, metadataOnly: false });
  assert.equal(registrations.length, 2);
  assert.ok(registrations[0].disposed);
  assert.equal(links("result")[0].line, 10);
  for (const item of context.subscriptions) item.dispose();
  assert.ok(registrations[1].disposed);
  assert.equal(events.listenerCount("refresh"), 0);
  assert.equal(events.listenerCount("remove"), 0);
});
