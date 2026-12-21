# Local extension API

Tarborist exports these optional display hooks to extensions in the same
Positron extension host. They do not execute targets or grant file access.

- setTargetReadHighlights(folder, names): highlight named targets in that workspace.
- setPipelineRunActivity(folder, runId, active): mark a pipeline invocation
  started or finished. Use the absolute workspace directory, a unique opaque ID
  made of up to 128 letters, digits, underscores, or hyphens, and a boolean.
  Signal true when execution starts and false with the same ID in finally.
  A graph stays running until the last active invocation in its workspace ends.
  Do not send code, progress logs, output, or file contents through this hook.
- setPipelineProgress(folder, runId, update): send live display-only progress to
  an active invocation. Omit `target` for the one-line pipeline banner; otherwise
  provide the exact target name. An update can set `message` (plain text, up
  to 240 characters), `progress`, or both. Progress applies to a target only.
  One fraction from 0 to 1 is shown as a donut by the target name. Send an
  array of two to four such fractions for parallel progress meters in the
  note; the fractions are shown separately with no implied weighting.
  Omitted fields are unchanged. An empty message clears the text. Send concise
  stage labels, never raw output or record values. The newest active run is
  displayed in each workspace, with at most 100 recent target annotations, and
  ending a run drops its progress. An unknown target does not create a node.
  Progress of 1 is visual only and does not certify success. The notch counts
  target statuses separately from the per-target gauge, and excludes groups.
  The meter is indeterminate until this run reports a target state. Previously
  built targets count only after the run reports a skip or completion.

- setGoalTurnStatus(folder, turnId, status): report the current agent turn in a
  trusted workspace. Call with "running" and a fresh turn ID to claim the Goal
  bar. Then send "clarification" while waiting for an answer, "resumed" to clear
  the question on resume, "done" at turn completion, or null to clear the turn.
  Use the same turn ID for updates. Status is local to the graph workspace;
  it never signifies a pipeline build result and is not saved to disk.
- setCommandActivity(folder, runId, update, keepVisible = false): display a
  command’s goal and expected effects in the graph’s floating goal panel. Pass
  plain-text `{ goal, effects }` when the approved command actually starts.
  Each new command is numbered for that workspace and becomes the latest
  item. On finish, pass `null` with the same ID and `true` as the fourth argument
  to retain the entry. A matching `null` without the retain flag clears the
  workspace’s goal history; finishing an older command cannot alter it. The
  workspace pane can page through 100 recent entries held locally in memory,
  independent of pipeline status, with 2,048 characters per field. Do not pass
  command text, output, file contents, or other fields.

Native process checks still work for locally executed pipelines. Targets store
changes alone no longer mark a graph running.
