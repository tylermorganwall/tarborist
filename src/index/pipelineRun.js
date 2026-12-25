"use strict";

const { execFile } = require("node:child_process");
const fs = require("node:fs/promises");
const path = require("node:path");
const { promisify } = require("node:util");

const execute = promisify(execFile);
const active = new Set(["dispatched", "started", "running"]);

function parseCoordinator(text) {
  const fields = new Map(text.split(/\r?\n/).map((line) => line.split("|")));
  const pid = fields.get("pid");
  const created = fields.get("created");
  if (!/^[1-9][0-9]{0,9}$/.test(pid) || Number(pid) > 2147483647
      || !/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d(?:\.\d+)?$/.test(created)) {
    return null;
  }
  const start = Date.parse(created.replace(" ", "T") + "Z");
  return Number.isFinite(start) ? { pid: Number(pid), start } : null;
}

async function coordinatorStart(pid) {
  if (!Number.isInteger(pid) || pid < 1 || pid > 2147483647) {
    return null;
  }
  try {
    if (process.platform === "win32") {
      const systemRoot = process.env.SystemRoot || "C:\\Windows";
      const executable = path.join(systemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
      const { stdout } = await execute(executable, [
        "-NoProfile", "-NonInteractive", "-Command",
        `$p = Get-Process -Id ${pid} -ErrorAction SilentlyContinue; if ($p) { $p.StartTime.ToUniversalTime().ToString("o") }`
      ], { windowsHide: true, timeout: 2500, maxBuffer: 4096 });
      return stdout.trim() ? Date.parse(stdout.trim()) : null;
    }
    const { stdout } = await execute(process.platform === "darwin" ? "/bin/ps" : "/usr/bin/ps",
      ["-p", String(pid), "-o", "lstart=", "-o", "stat="],
      { timeout: 1500, maxBuffer: 4096, env: { LC_ALL: "C", TZ: "UTC" } });
    const match = stdout.trim().match(/^(.+?\d{4})\s+([A-Za-z][^\s]*)$/);
    if (!match || match[2].startsWith("Z")) {
      return null;
    }
    return Date.parse(match[1] + " UTC");
  } catch (error) {
    if (process.platform !== "win32" && error.code === 1 && !error.stdout && !error.stderr) {
      return null;
    }
    return NaN;
  }
}

function summarizeRun(progress, coordinator, observedStart) {
  const lines = progress.split(/\r?\n/);
  const header = lines.shift().split("|");
  const nameColumn = header.indexOf("name");
  const stateColumn = header.indexOf("progress");
  const typeColumn = header.indexOf("type");
  const parentColumn = header.indexOf("parent");
  const latest = new Map();
  if (nameColumn < 0 || stateColumn < 0) {
    return { state: "unknown", active: [], done: [] };
  }
  for (const line of lines) {
    const fields = line.split("|");
    if (fields[nameColumn] && fields[stateColumn]) {
      latest.set(fields[nameColumn], {
        state: fields[stateColumn].trim().toLowerCase(),
        parent: fields[typeColumn] === "branch" ? fields[parentColumn] : null
      });
    }
  }
  const dispatched = new Set();
  const executing = new Set();
  const errored = new Set();
  const done = new Set();
  const completed = new Set();
  const skipped = new Set();
  const canceled = new Set();
  for (const [name, row] of latest) {
    const target = row.parent || name;
    if (row.state === "dispatched" || row.state === "started") dispatched.add(target);
    else if (active.has(row.state)) executing.add(target);
    else if (["errored", "error"].includes(row.state)) errored.add(target);
    else if (!row.parent && ["canceled", "cancelled"].includes(row.state)) canceled.add(name);
    else if (!row.parent && ["completed", "built", "skipped"].includes(row.state)) {
      done.add(name);
      if (row.state === "skipped") skipped.add(name);
      else completed.add(name);
    }
  }
  for (const name of executing) dispatched.delete(name);
  const activeNames = [...executing, ...dispatched];
  const recorded = {
    executing: [...executing], dispatched: [...dispatched], errored: [...errored],
    done: [...done], completed: [...completed], skipped: [...skipped],
    ...(canceled.size ? { canceled: [...canceled] } : {})
  };
  // A long-lived interactive R session can remain alive after tar_make().
  if (!activeNames.length) return { state: "idle", active: [], ...recorded };
  if (!coordinator || !Number.isFinite(observedStart) || Math.abs(coordinator.start - observedStart) >= 1010) {
    return { state: "unknown", active: [], done: [], recorded };
  }
  return { state: "running", active: activeNames, ...recorded };
}

async function readPipelineRun(root, findStart = coordinatorStart, since) {
  const metadata = path.join(root, "_targets", "meta");
  try {
    const file = path.join(metadata, "process");
    const info = await fs.stat(file);
    if (!info.isFile() || info.size > 4096) {
      return { state: "unknown", active: [], done: [] };
    }
    const coordinator = parseCoordinator(await fs.readFile(file, "utf8"));
    if (!coordinator) {
      return { state: "unknown", active: [], done: [] };
    }
    const progressFile = path.join(metadata, "progress");
    const progressInfo = await fs.stat(progressFile);
    if (!progressInfo.isFile() || progressInfo.size > 32 * 1024 * 1024) {
      return { state: "unknown", active: [], done: [] };
    }
    if (progressInfo.mtimeMs + 2000 < info.mtimeMs ||
        (since !== undefined && (info.mtimeMs < since || progressInfo.mtimeMs < since))) {
      // The progress still belongs to the last invocation.
      return { state: "unknown", active: [], done: [] };
    }
    const progress = await fs.readFile(progressFile, "utf8");
    const hasDispatch = /\|(?:started|dispatched|running)(?:\||\r?$)/m.test(progress);
    const run = {
      ...summarizeRun(progress, coordinator, hasDispatch && since === undefined ? await findStart(coordinator.pid) : null),
      runId: [coordinator.pid, coordinator.start, info.mtimeMs].join(":")
    };
    // Briefly display newly written external progress without claiming that a
    // worker is still alive in a different process namespace.
    if (run.recorded && Date.now() - progressInfo.mtimeMs < 30_000)
      return { ...run, recent: true };
    return run;
  } catch (error) {
    return { state: error.code === "ENOENT" ? "idle" : "unknown", active: [], done: [] };
  }
}

// Worker namespaces may not share the extension host's process table.
// Observe persisted changes separately from verified running targets.
async function observePipelineProgress(root, observation = {}) {
  const directory = path.join(root, "_targets", "meta");
  const parts = await Promise.all(["progress", "meta"].map(async (name) => {
    try {
      const info = await fs.stat(path.join(directory, name));
      return info.isFile() ? `${info.mtimeMs}:${info.size}` : "";
    } catch {
      return "";
    }
  }));
  if (parts.every((part) => !part)) return { signature: null, seen: false };
  const signature = parts.join("|");
  return {
    signature,
    seen: Boolean(observation.seen || (observation.signature !== undefined && signature !== observation.signature))
  };
}

module.exports = { coordinatorStart, parseCoordinator, readPipelineRun, summarizeRun, observePipelineProgress };
