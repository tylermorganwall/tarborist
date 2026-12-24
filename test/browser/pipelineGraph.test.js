"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");
const { chromium } = require("playwright");
const { createPipelineGraph, loadStandaloneGraphAssets } = require("../../scripts/pipeline-graph");
const { renderGraphSvg } = require("../../src/visualization/renderGraph");
const { getPipelineGraphHtml } = require("../../src/visualization/webviewHtml");

let browser, html;

test.before(async () => {
  const script = path.resolve(__dirname, "../../examples/grouped_pipeline/_targets.R");
  const { graph, dot } = await createPipelineGraph({ script });
  const { scriptText, modelScriptText, styleText } = loadStandaloneGraphAssets();
  html = getPipelineGraphHtml({
    graph, dot, svg: await renderGraphSvg(dot), nonce: "test",
    scriptText, modelScriptText, styleText
  });
  browser = await chromium.launch();
});

test.after(() => browser?.close());

async function openGraph(t) {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });

  // Freeze animation frames before the graph loads so input can interrupt a tween.
  await page.clock.install({ time: new Date(0) });
  await page.clock.pauseAt(new Date(60000));
  await page.evaluate(() => {
    window.acquireVsCodeApi = () => ({
      getState: () => ({ followActivity: true }),
      setState() {},
      postMessage() {}
    });
  });
  await page.setContent(html);
  assert.ok(await page.isChecked("#follow-activity"));
  const viewport = page.locator("#graph-viewport");
  const target = page.getByRole("button", { name: "Inspect target observations" });
  const viewBox = () => viewport.locator("svg").getAttribute("viewBox");
  const captured = () => viewport.evaluate((element) => element.hasPointerCapture(window.pointerId));
  return { page, viewport, target, viewBox, captured };
}

async function reportRun(page, name, done = []) {
  await page.evaluate(({ name, done }) => {
    const run = { state: "running", active: [name], done };
    window.dispatchEvent(new MessageEvent("message", { data: { type: "pipelineRunStatus", run } }));
  }, { name, done });
}

async function pressSpaceAndMouse(page, target) {
  await target.focus();
  await target.evaluate((element) => {
    element.addEventListener("pointerdown", (event) => {
      window.pointerId = event.pointerId;
    }, { once: true });
  });
  const box = await target.locator(".target-shape").boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.keyboard.down("Space");
  await page.mouse.down();
  return { x, y };
}

test("Space-drag interrupts following until the active target changes", async (t) => {
  const { page, viewport, target, viewBox, captured } = await openGraph(t);
  const initial = await viewBox();
  await reportRun(page, "observations");
  await page.clock.runFor(160);
  const moving = await viewBox();
  assert.notEqual(moving, initial);
  await page.clock.runFor(80);
  const beforeDrag = await viewBox();
  assert.notEqual(beforeDrag, moving, "camera should still be moving");

  const { x, y } = await pressSpaceAndMouse(page, target);
  await page.mouse.move(x + 40, y + 15);
  const manual = await viewBox();
  assert.notEqual(manual, beforeDrag);
  assert.ok(await captured());
  await page.clock.runFor(1000);
  assert.equal(await viewBox(), manual, "the interrupted tween must not overwrite the pan");

  await page.keyboard.up("Space");
  assert.equal(await captured(), false);
  await page.mouse.move(x + 45, y + 15);
  assert.equal(await viewBox(), manual, "Space release ends the drag before pointerup");
  await page.mouse.up();
  assert.equal(await target.getAttribute("aria-pressed"), "false");

  await reportRun(page, "observations");
  await page.clock.runFor(1000);
  assert.equal(await viewBox(), manual, "a status refresh must preserve manual navigation");

  await reportRun(page, "clean_data", ["observations"]);
  await page.clock.runFor(1000);
  assert.notEqual(await viewBox(), manual);
  const next = await page.locator('[aria-label="Inspect target clean_data"] .target-shape').boundingBox();
  const bounds = await viewport.boundingBox();
  assert.ok(Math.abs(next.x + next.width / 2 - bounds.x - bounds.width / 2) < 1,
    "camera should center the newly active target");
});

test("pointer cancellation ends a Space-drag and suppresses the trailing click", async (t) => {
  const { page, viewport, target, viewBox, captured } = await openGraph(t);
  const { x, y } = await pressSpaceAndMouse(page, target);
  await page.mouse.move(x + 40, y + 15);
  const manual = await viewBox();
  assert.ok(await captured());
  await viewport.evaluate((element) => {
    element.dispatchEvent(new PointerEvent("pointercancel", { pointerId: window.pointerId }));
  });
  assert.equal(await captured(), false);
  await page.mouse.move(x + 150, y + 80);
  assert.equal(await viewBox(), manual);
  await page.keyboard.up("Space");
  // Explicitly deliver the click even if Chromium would retarget it to the viewport.
  await target.dispatchEvent("click");
  assert.equal(await target.getAttribute("aria-pressed"), "false");
  await page.mouse.up();
  assert.equal(await target.getAttribute("aria-pressed"), "false");
  await target.click();
  assert.equal(await target.getAttribute("aria-pressed"), "true");
});

test("movement below the drag threshold leaves the camera animation running", async (t) => {
  const { page, target, viewBox, captured } = await openGraph(t);
  await reportRun(page, "observations");
  await page.clock.runFor(160);
  const moving = await viewBox();
  const { x, y } = await pressSpaceAndMouse(page, target);
  await page.mouse.move(x + 3, y);
  assert.equal(await viewBox(), moving);
  assert.ok(await captured());
  await page.mouse.up();
  await page.keyboard.up("Space");
  assert.equal(await target.getAttribute("aria-pressed"), "false");
  await page.clock.runFor(1000);
  assert.notEqual(await viewBox(), moving);
});

test("Space without a drag activates a focused target or subpipeline on release", async (t) => {
  const { page, target } = await openGraph(t);
  const group = page.getByRole("button", { name: "Select subpipeline targets_inputs" });
  for (const element of [target, group]) {
    await element.focus();
    await page.keyboard.down("Space");
    assert.equal(await element.getAttribute("aria-pressed"), "false");
    await page.keyboard.up("Space");
    assert.equal(await element.getAttribute("aria-pressed"), "true");
  }
});

test("subpipeline-only overview updates per-group remaining counts and toggles back", async (t) => {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error));
  t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
  const script = path.resolve(__dirname, "../../examples/grouped_pipeline/_targets.R");
  const { graph, dot } = await createPipelineGraph({ script, subpipelinesOnly: true });
  const { scriptText, modelScriptText, styleText } = loadStandaloneGraphAssets();
  const { buildSubpipelineOverview } = require("../../media/pipelineGraphModel");
  const overview = buildSubpipelineOverview(graph);
  await page.evaluate(() => {
    window.sent = [];
    window.acquireVsCodeApi = () => ({ getState: () => ({}), setState() {}, postMessage: message => sent.push(message) });
  });
  await page.setContent(getPipelineGraphHtml({graph, dot, svg: await renderGraphSvg(dot), nonce:"test", scriptText, modelScriptText, styleText, renderOptions:{subpipelinesOnly:true}}));
  assert.equal(await page.locator(".overview-node").count(), overview.boxes.length);
  assert.equal(await page.locator(".overview-donut").count(), overview.boxes.length);
  assert.ok(await page.locator(".overview-node").evaluateAll(nodes=>nodes.every(node=>{
    const shape=node.querySelector(".target-shape").getBoundingClientRect();
    const donut=node.querySelector(".overview-donut").getBoundingClientRect();
    return donut.bottom <= shape.top && Math.abs((donut.left+donut.right)-(shape.left+shape.right)) < 2;
  })));
  assert.equal(await page.locator(".edge").count(), overview.edges.length);
  const box = overview.boxes[0];
  const node = page.locator("#" + box.id);
  const target = box.targets[0].name;
  await page.evaluate(name => window.dispatchEvent(new MessageEvent("message",{data:{type:"pipelineRunStatus",run:{state:"running",active:[],done:[name],completed:[name],skipped:[],errored:[]}}})),target);
  assert.match(await node.locator(".overview-remaining").textContent(), new RegExp((box.targets.length-1) + " remaining / " + box.targets.length));
  assert.equal(await node.locator(".overview-donut-label").textContent(), Math.round(100/box.targets.length)+"%");
  assert.equal(await node.locator(".overview-donut-completed").getAttribute("visibility"), "visible");
  assert.equal(await node.locator(".overview-donut-cached").getAttribute("visibility"), "hidden");
  await page.evaluate(names => window.dispatchEvent(new MessageEvent("message",{data:{type:"pipelineRunStatus",run:{state:"running",active:[],done:names,completed:[names[0]],skipped:names.slice(1),errored:[]}}})),box.targets.map(t=>t.name));
  assert.equal(await node.locator(".overview-donut-label").textContent(), "100%");
  assert.equal(await node.locator(".overview-donut").count(), 1);
  const overviewToggle = page.locator("#subpipelines-only");
  assert.equal(await overviewToggle.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator("#live-refresh + #subpipelines-only").count(), 1);
  assert.equal(await page.locator("#appearance-options #subpipelines-only").count(), 0);
  await overviewToggle.focus();
  await page.keyboard.press("Space");
  assert.equal(await page.evaluate(()=>sent.filter(m=>m.type==="setLayout").at(-1).subpipelinesOnly), false);
});

test("recorded errors are present in target hover and selected-target inspector", async (t)=>{
  const page=await browser.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error));
  t.after(async()=>{await page.close();assert.deepEqual(errors,[]);});
  const script=path.resolve(__dirname,"../fixtures/meta_status_decorations/_targets.R");
  const {graph,dot}=await createPipelineGraph({script});
  const {scriptText,modelScriptText,styleText}=loadStandaloneGraphAssets();
  await page.setContent(getPipelineGraphHtml({graph,dot,svg:await renderGraphSvg(dot),nonce:"test",scriptText,modelScriptText,styleText}));
  const errorNode=page.getByRole("button",{name:"Inspect target error_only"});
  assert.match(await errorNode.locator("title").textContent(),/Recorded error:\nerror text/);
  await errorNode.click();
  assert.equal(await page.locator("#target-error").textContent(),"Recorded error:\nerror text");
});


test("Graph appearance fits a short pane without wasting space; scrolling remains available in tiny panes", async (t) => {
  const { page } = await openGraph(t);
  // The ordinary-height menu previously had a 50vh ceiling and separated
  // checkboxes from their labels, forcing a scrollbar even when it fit.
  await page.setViewportSize({ width: 900, height: 440 });
  await page.locator("#graph-appearance summary").click();
  const menu = page.locator("#appearance-options");
  const measure = () => menu.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const checkbox = element.querySelector("#follow-activity").getBoundingClientRect();
    const label = element.querySelector("#follow-activity-option").getBoundingClientRect();
    return { rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width },
      height: element.clientHeight, content: element.scrollHeight,
      checkbox: { y: checkbox.y, height: checkbox.height },
      label: { y: label.y, height: label.height },
      horizontal: getComputedStyle(element.querySelector("#follow-activity-option")).flexDirection };
  });
  await page.waitForFunction(() => document.querySelector("#appearance-options").style.top !== "");
  const compact = await measure();
  assert.ok(compact.rect.width >= 300, "desktop popover should be wider than before");
  assert.ok(compact.height >= compact.content, "no unnecessary vertical scrollbar");
  assert.equal(compact.horizontal, "row");
  assert.ok(Math.abs(compact.checkbox.y + compact.checkbox.height/2 -
    compact.label.y - compact.label.height/2) < 1);
  assert.ok(compact.checkbox.height <= 16);
  assert.ok(compact.rect.left >= 8 && compact.rect.right <= 892);
  assert.ok(compact.rect.top >= 8 && compact.rect.bottom <= 432);

  // Real viewport bounds still apply when the editor is extremely small.
  await page.setViewportSize({ width: 440, height: 280 });
  await page.clock.runFor(60);
  const tiny = await measure();
  assert.ok(tiny.rect.left >= 8 && tiny.rect.right <= 432);
  assert.ok(tiny.rect.top >= 8 && tiny.rect.bottom <= 272);
  await menu.locator("#reset-layout").scrollIntoViewIfNeeded();
  assert.ok(await menu.locator("#reset-layout").isVisible());
  await menu.locator("#flow-direction").focus();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#graph-appearance").evaluate(el => el.open), false);
  assert.equal(await page.locator("#graph-appearance summary").evaluate(el => document.activeElement === el), true);
});
