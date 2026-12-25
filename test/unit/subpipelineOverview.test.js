"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {createPipelineGraph}=require("../../scripts/pipeline-graph");
const {renderGraphSvg}=require("../../src/visualization/renderGraph");
const {getPipelineGraphHtml}=require("../../src/visualization/webviewHtml");
const {buildSubpipelineOverview,subpipelineProgress,subpipelineColors,buildGraphDot,
  filterGraphUpstream,targetErrorDescription}=require("../../media/pipelineGraphModel");
const {readPipelineRun}=require("../../src/index/pipelineRun");

test("collapse nested subpipelines and ungrouped targets, dedupe links, keep real target counts", async()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),"tarborist-overview-"));
  try{
    const script=path.join(root,"_targets.R");
    fs.writeFileSync(script,`library(targets)
inputs <- list(tar_target(a,1),tar_target(b,2))
nested <- list(tar_target(nested_a,a+b),tar_target(nested_b,a))
analysis <- list(nested,tar_target(result,nested_a+nested_b))
reports <- list(tar_target(report,{tar_cancel(TRUE);result}),tar_target(publish,report))
list(inputs,analysis,reports,tar_target(other,b))
`);
    const {graph,dot}=await createPipelineGraph({script,subpipelinesOnly:true});
    assert.equal(graph.partial,false);
    assert.equal(graph.nodes.length,8);
    const overview=buildSubpipelineOverview(graph);
    const boxes=new Map(overview.boxes.map(b=>[b.label,b]));
    assert.deepEqual([...boxes.keys()],["inputs","analysis","reports","Ungrouped targets"]);
    assert.deepEqual(boxes.get("analysis").targets.map(t=>t.name),["nested_a","nested_b","result"]);
    const ids=new Map(overview.boxes.map(b=>[b.id,b.label]));
    assert.deepEqual(overview.edges.map(e=>[ids.get(e.from),ids.get(e.to),e.count]),[
      ["inputs","analysis",3],["inputs","Ungrouped targets",1],["analysis","reports",1]
    ]);
    const reports=subpipelineProgress(boxes.get("reports"));
    assert.equal(reports.predicted,2);assert.equal(reports.remaining,0);assert.equal(reports.completed,0);assert.equal(reports.eligible,0);assert.equal(reports.fraction,null);
    const run={state:"running",completed:["a","nested_a"],skipped:["b"],active:["nested_b"],errored:["result"]};
    const inputs=subpipelineProgress(boxes.get("inputs"),run);
    assert.equal(inputs.remaining,0);assert.equal(inputs.completed,1);assert.equal(inputs.cached,1);assert.equal(inputs.fraction,1);
    const analysis=subpipelineProgress(boxes.get("analysis"),run);
    assert.equal(analysis.remaining,2);assert.equal(analysis.active,1);assert.equal(analysis.failed,1);assert.equal(analysis.fraction,1/3);
    assert.equal(subpipelineColors(boxes.get("analysis"),analysis).stroke,"#B9474C");
    assert.match(dot,/summary_\d+ -> summary_\d+/);
    assert.match(dot,/0 remaining \/ 2/);
    assert.doesNotMatch(dot,/cluster_|label="nested_a"/);
    const svg=await renderGraphSvg(dot);
    assert.equal((svg.match(/class="node"/g)||[]).length,4);
    assert.match(svg,/0 remaining \/ 2/);
    const markup=getPipelineGraphHtml({graph,svg,dot,renderOptions:{subpipelinesOnly:true},nonce:"test"});
    assert.match(markup,/<button id="live-refresh"[^>]*>Live refresh<\/button>\s*<button id="subpipelines-only" type="button" aria-pressed="true"/);
    assert.doesNotMatch(markup,/<input id="subpipelines-only"/);
    assert.doesNotMatch(markup.slice(markup.indexOf('id="appearance-options"'),markup.indexOf('</details>',markup.indexOf('id="appearance-options"'))),/subpipelines-only/);
    const detailed=buildGraphDot(graph,{subpipelinesOnly:false});
    assert.match(detailed,/label="nested_a"/);
    const filtered=filterGraphUpstream(graph,"result");
    assert.deepEqual(buildSubpipelineOverview(filtered).boxes.map(b=>b.label),["inputs","analysis"]);
  }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test("current-run counts do not treat cached previous builds as finished",()=>{
  const box={label:"example",targets:[{name:"a",status:"built"},{name:"b",status:"last_error"},{name:"c",status:"canceled"}]};
  assert.equal(subpipelineProgress(box).remaining,1);
  const run={state:"running",active:["a"],errored:["b"],canceled:["c"]};
  const progress=subpipelineProgress(box,run);
  assert.equal(progress.completed,0);assert.equal(progress.remaining,2);
  assert.equal(progress.active,1);assert.equal(progress.failed,1);assert.equal(progress.canceled,1);
});

test("graph hover uses actual recorded error and keeps metadata available in the SVG and inspector",async()=>{
  const script=path.resolve(__dirname,"../fixtures/meta_status_decorations/_targets.R");
  const {graph,dot}=await createPipelineGraph({script});
  const target=graph.nodes.find(n=>n.name==="error_only");
  assert.equal(target.error,"error text");
  assert.equal(targetErrorDescription(target),"Recorded error:\nerror text");
  assert.equal(targetErrorDescription(target,"completed"),"");
  assert.equal(targetErrorDescription({status:"unbuilt"},"error"),"Error reported; no error text is recorded yet.");
  assert.match(dot,/Recorded error:\\nerror text/);
  const svg=await renderGraphSvg(dot);assert.match(svg,/error text/);
  assert.match(getPipelineGraphHtml({graph,svg,dot,nonce:"test"}),/id="target-error"/);
});

test("fresh progress records retain canceled stem targets separately from completed work",async()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),"tarborist-run-cancel-"));
  try{
    const dir=path.join(root,"_targets","meta");fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,"process"),"pid|123\ncreated|2026-01-01 00:00:00\n");
    fs.writeFileSync(path.join(dir,"progress"),"name|type|parent|progress\na|stem||canceled\nb|stem||completed\nbranch_c|branch|c|canceled\n");
    const run=await readPipelineRun(root,async()=>undefined);
    assert.deepEqual(run.canceled,["a"]);
    assert.deepEqual(run.completed,["b"]);
  }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test("overview donut uses live green/completed, blue/cached and white remaining segments",()=>{
  const vm=require("node:vm");
  const source=fs.readFileSync(path.resolve(__dirname,"../../media/pipelineGraph.js"),"utf8");
  // Exercise the actual badge renderer with a minimal SVG DOM, including updates.
  class Element {
    constructor(tag,attrs={}) { this.tag=tag;this.attrs=attrs;this.children=[];this.dataset={};this.textContent=""; }
    setAttribute(name,value){this.attrs[name]=String(value);}
    getAttribute(name){return this.attrs[name];}
    append(...items){this.children.push(...items);}
    querySelector(selector){const cls=selector.slice(1);for(const child of this.children){
      if(child.attrs.class===cls)return child;
      const found=child.querySelector(selector);if(found)return found;
    }}
  }
  const ctx=vm.createContext({progressSvg:(tag,attrs)=>new Element(tag,{...attrs})});
  vm.runInContext(source.slice(source.indexOf("  function drawOverviewDonut("),source.indexOf("  function mountOverview()"))+"\nthis.draw=drawOverviewDonut;",ctx);
  const group=new Element("g"),shape=new Element("rect",{class:"target-shape"});
  shape.getBBox=()=>({x:10,y:20,width:100,height:40});
  group.append(shape);
  const box={label:"mixed",targets:[{name:"complete"},{name:"cached"},{name:"active"},{name:"excluded",predictedCancellation:true}]};
  const run={state:"running",completed:["complete"],skipped:["cached"],active:["active"]};
  const progress=subpipelineProgress(box,run);
  assert.equal(progress.eligible,3);
  assert.equal(progress.fraction,2/3);
  ctx.draw(group,progress);
  const donut=group.querySelector(".overview-donut");
  assert.equal(donut.attrs.transform,"translate(60 0)"); // disc radius 17, 3 units above shape
  assert.equal(donut.querySelector(".overview-donut-label").textContent,"67%");
  assert.equal(donut.querySelector(".overview-donut-track").attrs.stroke,"#ffffff");
  const green=donut.querySelector(".overview-donut-completed");
  const blue=donut.querySelector(".overview-donut-cached");
  assert.ok(Math.abs(Number(green.attrs["stroke-dasharray"].split(" ")[0])-100/3)<1e-9);
  assert.ok(Math.abs(Number(blue.attrs["stroke-dashoffset"])+100/3)<1e-9);
  ctx.draw(group,subpipelineProgress(box,{...run,active:[],completed:["active","complete"]}));
  assert.equal(group.querySelector(".overview-donut"),donut);
  assert.equal(donut.querySelector(".overview-donut-label").textContent,"100%");
  ctx.draw(group,subpipelineProgress({label:"cancel",targets:[{name:"a",predictedCancellation:true}]}));
  assert.equal(donut.querySelector(".overview-donut-label").textContent,"–");
  assert.equal(green.attrs.visibility,"hidden");assert.equal(blue.attrs.visibility,"hidden");
  assert.equal(donut.querySelector(".overview-donut-track").attrs.stroke,"#9aa0a8");
});
