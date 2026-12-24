"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { createPipelineGraph } = require("../../scripts/pipeline-graph");
const { graphNodeStatus, graphNodeLiveStatus, graphRunCounts, filterGraphUpstream, cancellationDescription } = require("../../media/pipelineGraphModel");
const { renderGraphSvg } = require("../../src/visualization/renderGraph");

async function withPipeline(code, run, config = null) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tarborist-cancel-"));
  try {
    const script = path.join(root, "_targets.R");
    fs.writeFileSync(script, code);
    if (config !== null) fs.writeFileSync(path.join(root, "config.R"), config);
    return await run(script);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

const targets = (graph) => new Map(graph.nodes.map(node => [node.name, node]));

test("constant cancellation grays the entire downstream chain, not inputs or independent targets", async () => {
  await withPipeline(`library(targets)
include_report <- FALSE
threshold <- 7
source_type <- "file"
inputs <- list(tar_target(input_data, 5), tar_target(flag, TRUE))
reports <- list(
  tar_target(report, {targets::tar_cancel(!include_report); input_data}),
  tar_target(publish, report),
  tar_target(archive, publish),
  tar_target(active_report, {tar_cancel(threshold < 7); input_data}),
  tar_target(fixed, {tar_cancel(flag && source_type == "file"); input_data}),
  tar_target(independent, input_data)
)
list(inputs, reports)
`, async script => {
    const { graph, dot } = await createPipelineGraph({ script });
    assert.equal(graph.partial, false);
    assert.deepEqual(graph.diagnostics, []);
    const nodes = targets(graph);
    assert.equal(nodes.get("report").cancelGuard, "true");
    assert.deepEqual(nodes.get("report").predictedCancellation, {kind:"guard",target:"report"});
    for (const child of ["publish","archive"]) {
      assert.equal(nodes.get(child).cancelGuard, undefined);
      assert.deepEqual(nodes.get(child).predictedCancellation, {kind:"upstream",target:"report"});
      assert.equal(graphNodeStatus(nodes.get(child)), "predicted_canceled");
    }
    assert.equal(nodes.get("active_report").cancelGuard, "false");
    assert.equal(nodes.get("fixed").cancelGuard, "true");
    for (const name of ["input_data","flag","independent","active_report"]) {
      assert.equal(nodes.get(name).predictedCancellation, undefined);
      assert.equal(nodes.get(name).status,"unbuilt");
    }
    assert.equal(graphNodeLiveStatus(nodes.get("report"), "idle", "built"), "predicted-canceled");
    assert.equal(graphNodeLiveStatus(nodes.get("report"), "running", "running"), "running");
    assert.equal(graphNodeLiveStatus(nodes.get("report"), "running", "completed"), "completed");
    assert.equal(graphNodeLiveStatus(nodes.get("report"), "running", "error"), "error");
    assert.equal(graphNodeLiveStatus(nodes.get("report"), "running", "waiting"), "predicted-canceled");
    assert.match(cancellationDescription(nodes.get("archive")), /depends on report/);
    const count=graphRunCounts(graph,{state:"running",active:[],completed:[],skipped:[],errored:[]});
    assert.equal(count.settled,0);
    assert.equal(count.outstanding,graph.nodes.length);
    assert.match(dot,/label=<report<FONT POINT-SIZE="9"[^>]*>&#160;\?<\/FONT>>/);
    assert.match(dot,/fillcolor="#DDE0E4"/);
    const svg=await renderGraphSvg(dot);
    assert.match(svg,/font-size="9.00"[^>]*>[^<]*\?<\/text>/);
    const filtered=filterGraphUpstream(graph,"archive");
    assert.deepEqual(targets(filtered).get("archive").predictedCancellation,{kind:"upstream",target:"report"});
    const excluded=await createPipelineGraph({script,exclude:["report"]});
    assert.deepEqual(targets(excluded.graph).get("archive").predictedCancellation,{kind:"upstream",target:"report"});
    // Explicit R network states are not overridden by the static forecast.
    const network={vertices:[{name:"report",status:"completed"},{name:"publish",status:"completed"}],edges:[{from:"report",to:"publish"}]};
    const authoritative=await createPipelineGraph({script,network});
    assert.equal(targets(authoritative.graph).get("report").cancelGuard,"true");
    assert.equal(targets(authoritative.graph).get("report").predictedCancellation,undefined);
    assert.equal(graphNodeStatus(targets(authoritative.graph).get("publish")),"completed");
  });
});

test("unresolved, lazy, masked, inactive, and changed guards do not falsely cancel", async () => {
  await withPipeline(`library(targets)
source("config.R")
targets_a <- list(
  tar_target(runtime, {tar_cancel(Sys.getenv("RUN") == "yes"); 1}),
  tar_target(unknown_branch, {if (Sys.getenv("RUN") == "yes") tar_cancel(TRUE); 1}),
  tar_target(dead_branch, {if(FALSE) tar_cancel(TRUE); 1}),
  tar_target(lazy, foo(tar_cancel(TRUE))),
  tar_target(local, {flag <- TRUE; tar_cancel(!flag); 1}),
  tar_target(local_branch, {if(TRUE) {flag <- TRUE}; tar_cancel(!flag); 1}),
  tar_target(opaque, {foo(); tar_cancel(TRUE); 1}),
  tar_target(masked, {tar_cancel <- function(...) NULL; tar_cancel(TRUE); 1}),
  tar_target(non_targets_pkg, other::tar_cancel(TRUE)),
  tar_target(plain_text, "tar_cancel(TRUE)"),
  tar_target(missing, tar_cancel(NA)),
  tar_target(noarg, tar_cancel()),
  tar_target(imported, tar_cancel(!flag)),
  tar_target(global_reassigned, tar_cancel(!flag))
)
flag <- TRUE
list(targets_a)
`, async script=>{
    const {graph}=await createPipelineGraph({script});
    assert.equal(graph.partial,false);
    const nodes=targets(graph);
    for(const name of ["runtime","unknown_branch","lazy","opaque","masked","missing"]) {
      assert.equal(nodes.get(name).cancelGuard,"unknown",name);
      assert.equal(nodes.get(name).predictedCancellation,undefined,name);
    }
    for(const name of ["dead_branch","local","local_branch","imported","global_reassigned"]) assert.equal(nodes.get(name).cancelGuard,"false",name);
    for(const name of ["non_targets_pkg","plain_text"]) assert.equal(nodes.get(name).cancelGuard,undefined,name);
    assert.equal(nodes.get("noarg").cancelGuard,"true");
  }, "flag <- FALSE\n");
});

test("source flags resolve and opaque mutation invalidates them; a flag edit restores normal colors", async()=>{
  await withPipeline('source("config.R")\nlist(tar_target(a,{tar_cancel(!flag);1}),tar_target(b,a))\n',
    async script=>{
      const first=await createPipelineGraph({script});
      assert.equal(targets(first.graph).get("a").cancelGuard,"true");
      assert.equal(targets(first.graph).get("b").predictedCancellation.kind,"upstream");
      fs.writeFileSync(path.join(path.dirname(script),"config.R"),"flag <- TRUE\n");
      const edited=await createPipelineGraph({script});
      assert.equal(targets(edited.graph).get("a").cancelGuard,"false");
      assert.equal(targets(edited.graph).get("b").predictedCancellation,undefined);
      fs.writeFileSync(path.join(path.dirname(script),"config.R"),"flag <- FALSE\nassign('flag', TRUE)\n");
      const dynamic=await createPipelineGraph({script});
      assert.equal(targets(dynamic.graph).get("a").cancelGuard,"unknown");
      assert.equal(targets(dynamic.graph).get("b").predictedCancellation,undefined);
    }, "flag <- FALSE\n");
});
