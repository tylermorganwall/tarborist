# Changelog

## Unreleased

- Click indexed target names in the Positron R Console to open their definitions or `tar_map()` calls on builds with the Console link provider API.

## 0.27.2

- Display live progress donuts above collapsed subpipelines, with green newly completed targets, blue up-to-date targets, and white remaining work. Cancellations are excluded from eligible work.

## 0.27.1

- Move Subpipelines only alongside Live refresh and compact the Graph appearance popover, which expands to the available viewport and scrolls only when needed.

## 0.27.0

- Show recorded target errors in hover and the inspector.
- Add a Subpipelines only graph view with deduplicated cross-group links and live remaining-target counts.

## 0.26.0

- Mark `tar_cancel()` guards with a question mark and conservatively gray out statically predicted cancellations and downstream targets, without executing R.

## 0.25.2

- Allow custom factory mappings to declare a fixed list of generated targets and internal dependencies, including optional output classes.

## 0.25.1

- Add declarative custom single-target factory mappings via workspace or user settings, supporting different parameter names and order without executing R.

## 0.25.0

- Hold Space and drag from a target to pan the graph. Release Space to end the drag; pressing Space without dragging still activates a focused target or subpipeline.

## 0.24.0

- Add **Follow active targets** under **Graph appearance**. The graph pans and zooms to frame live running or dispatched targets and target-read highlights with a cubic ease-in-out tween. Manual navigation pauses following until the active set changes; reduced-motion mode skips the tween.

## 0.23.13

- Show a DONE badge or a clarification stop sign in the Goal bar when a companion extension reports agent turn status.

## 0.23.12

- Default Effect to a single-line marquee. Click Effect to expand; Goal still opens expanded.

## 0.23.11

- Reduce the Goal and Effect text sizes slightly, in both expanded and marquee views.

## 0.23.10

- Move the goal panel below the inspector, outside the graph. Label the title bar and the Effect pane without repeating the Goal heading.
- Brighten and lengthen the goal update pulse.
- Leave vertical room in the graph for live target notifications.

## 0.23.9

- Click the title bar to fold the card to Goal #N, or click the goal or effects text to fold just that section.
- Keep the waiting text steady and pulse the border green when a goal changes.

## 0.23.8

- Give the floating goal panel larger text and fit its height to the content.
- Collapse Goal and Effects independently into scrolling lines, or shrink the panel to the goal number.

## 0.23.7

- Float the Current goal panel inside the graph, apart from the inspector scroll area.
- Put a single progress donut beside the target name. Show multiple progress meters in the note with white tracks for contrast.

## 0.23.6

- Make the goal pager larger and the display brighter, with English hyphenation.
- Draw target-read indicators in a topmost SVG layer.
- Distinguish targets completed by this run from up-to-date targets skipped by targets.

## 0.23.5

- Use a standard fixed-width font throughout the goal display.
- Align the history controls with the title on one text baseline.

## 0.23.4

- Use smaller, sharper goal text and compact CRT-style paging controls.
- Use brighter chromatic progress signs without outlines.

## 0.23.3

- Show the goal screen from startup with a fitted bitmap display and quick teletype animation.
- Number commands and page through the last 100 goals for this workspace session.
- Draw saturated subpipeline note colors above dependency paths and flow dots.

## 0.23.2

- Style Current goal as a low-fi CRT, with an animated pixel eye.
- Keep the last goal and expected effects visible between commands.
- Tint target progress notes in a dark shade of the owning subpipeline.

## 0.23.1

- Move pipeline details into the footer and layout controls into Graph appearance.
- Make the run meter easier to read, and animate high-contrast target annotations.
- Display the current command’s goal and expected effects in the inspector.

## 0.23.0

- Add a generic pipeline progress hook with live target annotations, optional progress donuts, and a one-line pipeline summary.
- Show completed and outstanding target counts and a progress bar in the running notch.

## 0.22.4

- Show Pipeline running… while a local Positron extension reports an active pipeline invocation. Follow its completion signal back to Idle. Workspace file changes alone no longer set the running label.

## 0.22.3

- Open the workspace graph before the configured pipeline script exists. Keep it open when that script is removed, and populate it when the script appears.

## 0.22.2

- Export the agent-neutral `setTargetReadHighlights(folder, names)` API. The old method is removed.

## 0.21.6

- Show an empty graph without partial-analysis warnings for blank or comment-only pipeline files.

## 0.21.5

- Distinguish progress observed in the store from a verified running process.

## 0.21.4

- Move graph caveats and interaction instructions into a single help button. Keep warnings, controls, and the legend visible.

## 0.21.3

- Show target descriptions first in editor and graph hovers. Recognize optional declared output classes, retain inferred or recorded fallbacks, hide unknown badges, and warn about conflicts without overriding declarations.

## 0.21.2

- Treat empty pipeline lists as no-ops and show the potential targets in optional runtime-guarded lists without running their condition.
- Add a graph action to record output types for selected stored targets in trusted Positron workspaces, and recognize more common data constructors.

## Unreleased

## [0.21.1] - 2026-12-11

- Show a single empty-pipeline message and place the status legend below the graph canvas. Remove explanatory captions from the drawing.

## [0.21.0] - 2026-12-11

- Resolve Quarto report paths from static assignments, aliases, and simple path constructors without running R. Honor the default project path when omitted.
- Add a workspace setting for alternate pipeline script filenames.
- Add outgoing object-type badges, a live Running/Idle outline, and pulsing targets with muted waiting edges.
- Include an optional R helper to record actual local target types without having the editor deserialize target objects.

## [0.20.0] - 2026-12-10

- Show animated dots along dependency edges in the direction of data flow, with a pause control and reduced-motion support.
- Add opt-in live refresh to the grouped graph. It rescans the pipeline every 10 seconds while visible, updating changed graphs in place without running targets.

## [0.18.1] - 2026-09-20

### Fixed

- Exclude named argument labels from target dependencies, preventing false cycle warnings for commands such as `list(abc = code)` inside target `abc`.

## [0.18.0] - 2026-09-15

### Fixed

- Release Tree-sitter trees after indexing, completion, hover, Quarto scanning, pipeline organization, and execution-position analysis, including failed operations. Published indexes now contain no Tree-sitter objects.
- Recover from failures during both parsing and tree traversal, serialize parser initialization and retries, and prevent obsolete initialization from replacing a newer parser.
- Withhold failed index snapshots, retry transient failures, and prevent refreshes from publishing after pipeline removal or extension disposal.
- Correct save-event handling and refresh nested pipelines, shared imports, missing imports that appear later, and Quarto dependencies. Preserve diagnostics from every pipeline that owns a shared file.
- Validate editor ranges against current source text, use the live enclosing target for completions, and discard obsolete editor updates. Clear per-pipeline decoration state when its root is removed.

### Changed

- Compute graph reachability on demand with a bounded cache, reuse equivalent pipeline/completion graphs, and use iterative cycle detection for deep pipelines.
- Refresh metadata without reparsing source or rebuilding its graph. Completions parse each document once per request and compute downstream counts when an item is resolved.
- Log refresh duration, parse counts, owned tree counts, and runtime generation for troubleshooting.

## [0.17.0] - 2026-05-30

### Fixed

- Hovering non-target text now returns no hover instead of surfacing Positron `Invalid argument` errors from copied editor positions.
- Completion and hover providers now recover after Tree-sitter parser resets and avoid noisy parser-unavailable errors while the parser runtime is being rebuilt.
- Fatal Tree-sitter WebAssembly runtime failures now trigger a fresh runtime reload and retry, reducing cases where indexing required an extension restart.
- AST wrapper handling now avoids hanging on malformed empty expression nodes.

## [0.16.0] - 2026-05-27

### Changed

- Target hovers now show indirect upstream target counts with a quick-pick link, matching the existing further-downstream navigation.

## [0.15.1] - 2026-05-22

### Changed

- Partial static pipeline analysis now logs actionable diagnostic summaries in the tarborist output channel.
- Hard index failures now include more reproduction context, including runtime details and open or dirty R documents that may have contributed unsaved buffer contents.

### Fixed

- Malformed assigned and inline sub-pipelines now report where recovery failed, including the sub-pipeline and target when tarborist can infer them.
- Tree-sitter parser failures now reset the cached parser instance so a later refresh can rebuild it without requiring an extension restart.

## [0.15.0] - 2026-05-05

### Added

- Target hovers and status decorations now read `_targets/meta/progress` so canceled targets are surfaced even when `_targets/meta/meta` does not have a completed build row.
- Added `tarborist.targetStatusDecorations.canceledColor` to configure the canceled-target status decoration color.

### Changed

- Status decorations now describe warning, error, and canceled target states consistently in settings, hover text, and README feature summaries.

## [0.14.0] - 2026-04-28

### Added

- Target heatmaps can now use direct descendant counts from the static target graph.

### Changed

- The default target heatmap metric is now direct descendant count instead of target size.

## [0.13.4] - 2026-04-25

### Fixed

- Clear downstream target invalidation markers after `tar_make()` when rebuilt upstream targets produce unchanged outputs, including chained downstream targets whose rebuilt intermediates did not change.

## [0.13.3] - 2026-04-24

### Fixed

- Delay target invalidation decorations until refreshed index ranges match the current file contents, preventing stale changed/downstream icons after edits that shift target positions.

## [0.13.2] - 2026-04-22

### Fixed

- Avoid eager metadata timestamp formatting during index refreshes, restoring fast UTC formatting and lazy cached timezone formatting for hover display.

## [0.13.1] - 2026-04-21

### Changed

- Bump extension metadata to retrigger release automation.

## [0.13.0] - 2026-04-20

### Added

- Configurable target metadata timestamp timezone support through `tarborist.timeZone`, defaulting to the extension host's detected system timezone when unset.

### Fixed

- Run-in-place cursor movement inside braced target command regions now advances to the next expression or preserved indentation point instead of jumping to the end of the target when more code remains.
- Dynamic branch metadata is now aggregated onto parent pattern targets, so heatmap and status coloring reflect built branch outputs instead of treating the parent as missing metadata.

## [0.12.0] - 2026-04-17

### Added

- Target invalidation decorations that detect code changes in written targets, mark directly changed targets, and separately mark downstream targets that may also be invalidated.

### Changed

- Invalidation decorations can now be configured to appear either on target definitions only or on both definitions and target references throughout the file.
- Status and invalidation icon decorations now defer to the normal target hover instead of attaching their own icon-specific hover text.

## [0.11.0] - 2026-04-15

### Added

- Static support for `tar_plan()` / `tarchetypes::tar_plan()` pipeline containers, including named `target = command` entries and mixed plans that also include ordinary target objects.

### Changed

- `tarborist: Organize Pipeline by DAG` now also reorders `tar_plan()` entries by dependency order while preserving tied order and keeping leading comments attached to their targets.

### Fixed

- Incomplete target command expressions inside malformed top-level `list(...)` and `tar_plan()` pipelines are now isolated to the surrounding target/factory, so later targets can still be recovered and partial-analysis warnings point at the broken target instead of the whole pipeline.
- DAG-based pipeline organization now keeps same-line trailing comments attached to their targets when entries are reordered, instead of duplicating or misassigning targets in commented lists.

## [0.10.0] - 2026-04-14

### Added

- A Positron-only `Targets: Run Here Without Moving Cursor` command that overrides Cmd/Ctrl+Enter in R editors and uses tarborist's pipeline-region awareness to run code in place.
- A `tarborist: Organize Pipeline by DAG` command that reorders literal pipeline lists so parent targets stay before their children while preserving original order for dependency ties.

### Changed

- Run-in-place execution now runs the current selection exactly when text is selected, executes the exact target command region for unbraced targets, falls back to Positron's normal statement execution for braced command blocks, refreshes the pipeline index first when the buffer is dirty, and then places the cursor at the end of the current valid command region instead of jumping to the end of the enclosing pipeline list.
- Run-in-place can now be turned off with `tarborist.executeInPlace.enabled`, which restores Positron's default Cmd/Ctrl+Enter behavior.
- The downstream hover quick-pick now sorts indirect descendants by child distance first and alphabetically second, and shows those distances as `[+N] target_name` labels.

### Fixed

- Pipeline organization keeps comments immediately above targets attached to the targets they describe, while leaving referenced sub-pipeline objects in place and organizing each literal sub-pipeline according to the targets it actually contains.

## [0.9.1] - 2026-04-13

### Fixed

- File-format targets now show `File size` in hover metadata instead of a generic `Size` label.
- File-format targets are excluded from heatmap background coloring so tracked files are not treated like in-memory object sizes.

## [0.9.0] - 2026-04-11

### Added

- Optional warning/error status decorations for target definition names, including configurable leading `▲` and `✖` icons/wavy colored underlines for targets whose last build recorded a warning or error in `_targets/meta/meta`.
- A separate configurable `not built yet` heatmap color for targets that have metadata rows but no recorded build timestamp.


## [0.8.0] - 2026-04-10

### Added

- Runtime duration from `_targets/meta/meta` is now shown in target hover metadata.
- An optional target heatmap that colors target definition names by `_targets/meta/meta` size or runtime using configurable thresholds, breaks, and palette values.

### Changed

- Direct-downstream targets now show a `<direct>` label when they are opened through the hover quick-pick instead of being listed inline.
- Target hovers no longer show the extra `Target info` section header above the metadata table.

### Fixed

- Pipeline `list(...)` diagnostics are now more specific: tarborist warns about likely missing commas between adjacent items, distinguishes invalid non-target list entries, and names unsupported target factories while pointing to `tarborist.additionalSingleTargetFactories` when appropriate.

## [0.7.0] - 2026-04-10

### Added

- Keyboard target navigation through workspace and document symbol providers, so targets can be reached from Go to Symbol in Workspace (`⌘T` / `Ctrl+T`), Go to Symbol in Editor, and the editor outline.
- Shared target-location handling for symbol, hover, and definition navigation so generated `tar_map()` targets consistently jump back to their generator location.
- Explicit regression coverage for positional `name, command` parsing in both `tar_target()` and target-like factories.
- Hover and definition navigation for target references inside `.qmd` and `.Rmd` documents, including parameterized Quarto patterns such as `tar_read_raw(params$raw_data)`.
- A Positron-only `Targets: tar_load Here` command that loads the target under the cursor or selection into `.GlobalEnv` from valid R target regions.

### Changed

- Target completions now wait for a three-character prefix before showing suggestions, including operator-triggered completion sessions inside valid target command and pattern regions.
- `Targets: tar_load Here` now resolves only single tarborist-known targets, is keybound only in valid target regions, and submits code to the Positron R console in silent mode so the generated wrapper is not echoed into the console.

## [0.6.1] - 2026-04-08

### Changed

- Removed the experimental `tarborist_make()` helper workflow and terminal/console link provider while upstream Positron infrastructure is pursued.
- Autocomplete now treats positions inside valid target/factory command bodies as completion regions even after unsaved edits grow past the last saved command range, and it retriggers on common operators such as `+`, `-`, `*`, `/`, `^`, `&`, `|`, `=`, and `%`.
- Autocomplete now uses the full statically available target universe instead of the final selected pipeline only, so helpers such as `tar_select_targets()` no longer trim the completion set, while downstream filtering still respects the full available DAG.
- Target hovers now use that same full available target universe, so targets excluded from the final pipeline still show full hover information together with an explicit note that they are disabled in the final pipeline.
- The hover title now links directly to the hovered target definition, and the further-downstream quick-pick now shows indirect-depth markers such as `<1 deep>` and `<2 deep>` before the file location.

## [0.6.0] - 2026-04-08

### Added

- A bundled `tarborist_make()` helper plus install/update commands for loading it into the active Positron R session with a tarborist-generated target manifest.
- A helper-driven `tarborist: Run tarborist_make() in R session` command that refreshes the manifest and runs `tarborist_make()` in the active Positron R console.
- Automatic background manifest refresh on save for workspaces where `tarborist_make()` has already been installed.
- Built-in parsing support for common single-target factories `tar_file()`, `tar_qs()`, and `tar_skip()`.

### Changed

- `tarborist_make()` now captures reporter stdout so dispatched/completed target lines are linkified in the console.
- The helper now prints an install confirmation when the manifest is set and returns invisibly so successful runs do not print a trailing `NULL`.
- Positron runtime diagnostics for helper commands now report the available runtime bridge state more clearly.
- tarborist popup errors now strip ANSI and CLI formatting before rendering user-facing messages.
- Tree-sitter/provider parse failures now log richer context, including provider phase, file, line, hovered word, and line/source previews, while tarborist errors no longer force the output channel to steal focus.
- Hover downstream summaries now show direct downstream targets inline when possible and collapse the rest into a `(+N further)` picker link.
- `tar_map()` template completions now wait for a two-character prefix before suggesting mapped target names.
- README now documents the helper-based `tarborist_make()` workflow and its current runtime limitations.

## [0.5.3] - 2026-04-06

### Fixed

- `tar_map()` now ignores a trailing `NULL` template entry instead of marking the template list as partially unsupported.

## [0.5.2] - 2026-04-06

### Changed

- The root `Static pipeline analysis is partial` diagnostic now summarizes the actual underlying issue locations and messages, so large pipelines surface where partial analysis is coming from by default.

## [0.5.1] - 2026-04-06

### Fixed

- `tar_map()` template expansion now recognizes configured `tar_target()`-like single-target factories such as `tar_file()` instead of emitting a spurious `Could not statically resolve tar_map() target template` diagnostic.
- User-facing diagnostics now refer to `tar_target()/target-like factory` in the remaining places where configured single-target factories share the same static parsing path.

## [0.5.0] - 2026-04-06

### Added

- Static support for parameterized `tar_quarto()` reports that reference raw targets through `tar_read_raw(params$target_name)`, `tar_load_raw(params$target_name)`, and related `params[[...]]` access.

## [0.4.0] - 2026-04-06

### Added

- Static support for `tar_assign()` targets defined with supported native-pipe `tar_target()` forms, including `expr |> tar_target()` and `expr |> tar_target(command = _)`.
- Optional support for additional user-configured single-target `tar_target()`-like factories through the `tarborist.additionalSingleTargetFactories` setting.
- Runtime hover metadata from `_targets/meta/meta`, including last updated time, status, size, warnings, and errors.
- Static support for selecting pipeline objects with `[[ ]]`, including selecting generated `tar_map()` targets into the final pipeline.
- Static support for `tar_map(values = some_symbol, names = some_column, ...)` when `some_symbol` is built from a supported static table subset, including `tidyr::expand_grid()`, `expand.grid()`, `dplyr::bind_rows()`, `rbind()`, and top-level `$` / `[[ ]]` column assignment.

### Changed

- README installation and supported-workflow documentation now reflects the current release flow and the currently supported `targets` / `tarchetypes` patterns.
- Runtime hover metadata now shows relative update ages, uses `not built yet` when a meta row exists without a build timestamp, and includes build age in related-target quick-pick descriptions.

### Fixed

- Trailing comments after the final pipeline expression no longer replace the pipeline with an unsupported expression.
- Comments inside `tar_assign({})` no longer trigger spurious `requires target factory assignments` warnings.

## [0.3.0] - 2026-04-05

### Added

- Optional support for additional user-configured single-target `tar_target()`-like factories through the `tarborist.additionalSingleTargetFactories` setting.
- Regression coverage for configured `tar_target()`-like factory aliases such as `tar_qs()` and `tar_parquet()`.

### Changed

- Workspace indexes now refresh when `tarborist.additionalSingleTargetFactories` changes, so newly configured factory aliases are picked up immediately.

## [0.2.0] - 2026-04-03

### Added

- Static support for `tar_assign()` target lists.
- Static support for `tar_select_targets()` with a tidyselect subset, including helpers like `starts_with()`, `ends_with()`, `contains()`, `matches()`, `everything()`, `all_of()`, and `any_of()`, plus `!`, `-`, `&`, `|`, `c()`, and `:`.
- Static support for `tar_quarto()` by scanning referenced `.qmd` and `.Rmd` files for `tar_read()` and `tar_load()` calls in R code chunks.
- Static support for `tar_combine()` so combined targets index their upstream target arguments correctly.
- Regression coverage for hover behavior around `tar_combine()` aliases.

### Changed

- `tar_map()` completions now suggest template target names inside `tar_map()` template code while continuing to suggest generated target names elsewhere in the pipeline.
- Static pipeline indexing now handles a broader slice of `targets` and `tarchetypes` workflows.

### Fixed

- Hovering a `tar_combine()` target object symbol now shows upstream targets instead of the generic pipeline-object hover.

## [0.1.0] - 2026-04-03

### Added

- Initial public release of `tarborist`.
- Static parsing of `_targets.R`, `source()`, and `tar_source()` imports.
- Indexing for direct `tar_target()` definitions and a supported static subset of `tar_map()`.
- Target hovers, Go to Definition, Ctrl-click navigation, document links for imports, and DAG-aware completions in valid pipeline regions.
- Static dependency graph construction and cycle diagnostics.
