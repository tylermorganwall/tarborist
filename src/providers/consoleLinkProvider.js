"use strict";

const vscode = require("vscode");
const { getTargetLocation, isValidTargetLocation } = require("../targetLocation");

const nameCharacter = String.raw`[\p{L}\p{M}\p{N}_.]`;
const identifier = new RegExp(`^${nameCharacter}+$`, "u");
const patterns = new WeakMap();

function targetPattern(targets) {
  // Scan ordinary R names once per line and look them up in the target map.
  // Only names containing punctuation or spaces need literal alternatives.
  // A source rebuild replaces the map, while metadata updates reuse it.
  if (!patterns.has(targets)) {
    const literals = [];
    for (const name of targets.keys()) {
      if (name && !identifier.test(name)) {
        literals.push(name);
      }
    }
    literals.sort((a, b) => b.length - a.length);
    const alternatives = literals.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    alternatives.push(`${nameCharacter}+`);
    patterns.set(targets, new RegExp(
      `(?<!${nameCharacter})(?:${alternatives.join("|")})(?!${nameCharacter})`, "gu"
    ));
  }
  return patterns.get(targets);
}

function linksForLine(line, index) {
  const targets = index.completionTargets || index.targets;
  const links = [];
  for (const match of line.matchAll(targetPattern(targets))) {
    const name = match[0];
    const target = targets.get(name);
    if (!target) continue;
    const location = getTargetLocation(target);
    if (!isValidTargetLocation(location)) continue;

    // JS string offsets already count UTF-16 code units. Only the destination
    // needs conversion from VS Code's zero-based positions to Positron's 1-based ones.
    links.push({
      startIndex: match.index,
      length: name.length,
      target: vscode.Uri.file(location.file),
      line: location.range.start.line + 1,
      column: location.range.start.character + 1,
      tooltip: `Open target ${name}`
    });
  }
  return links;
}

function initialPipelineRoot(indexManager) {
  if (indexManager.indices.size <= 1) return indexManager.indices.keys().next().value;

  // An editor on a shared import cannot tell us which pipeline wrote the line.
  const uri = vscode.window.activeTextEditor?.document.uri;
  return uri && indexManager.getPipelineRootForUri(uri, { requireUnique: true });
}

function registerConsoleLinkProvider(extensionContext, indexManager, positronApi) {
  const window = positronApi?.window;
  if (typeof window?.registerConsoleLinkProvider !== "function") return;

  const sessionRoots = new Map();
  let queried = false;
  const provider = {
    provideConsoleLinks(context, token) {
      if (context?.languageId !== "r" || !context.line || token?.isCancellationRequested) {
        return [];
      }
      queried = true;
      const { sessionId, line } = context;
      const root = sessionRoots.get(sessionId) || initialPipelineRoot(indexManager);
      const index = indexManager.indices.get(root);
      if (!index || index.stale || indexManager.dirtyRoots.has(root)) {
        return [];
      }

      const links = linksForLine(line, index);
      // Comparing open buffers to the snapshot is only necessary for hits.
      if (!links.length || !indexManager.isIndexCurrent(index)) return [];

      // Don't pin a session to an unrelated editor just because the user
      // passed the pointer over a line of ordinary console output.
      if (sessionId) sessionRoots.set(sessionId, root);
      return links;
    }
  };

  function register() {
    try {
      return window.registerConsoleLinkProvider("r", provider);
    } catch (error) {
      indexManager.logFailure("Could not register R Console links", error);
      return null;
    }
  }

  let registration = register();
  if (!registration) return;

  // Positron caches even empty results until the line or provider changes.
  // Invalidate once after a source refresh, never for build progress alone.
  function invalidateLinks() {
    if (!queried || !registration) return;
    queried = false;
    registration.dispose();
    registration = register();
  }

  extensionContext.subscriptions.push(
    indexManager.onDidRefresh(({ metadataOnly }) => {
      if (!metadataOnly) invalidateLinks();
    }),
    indexManager.onDidRemove(({ root }) => {
      for (const [sessionId, mappedRoot] of sessionRoots) {
        if (mappedRoot === root) sessionRoots.delete(sessionId);
      }
      invalidateLinks();
    }),
    { dispose: () => registration?.dispose() }
  );
}

module.exports = { registerConsoleLinkProvider };
