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
