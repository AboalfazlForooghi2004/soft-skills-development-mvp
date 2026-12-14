import {test} from "node:test";
import assert from "node:assert/strict";
import {runRoleplayBenchmark,cases} from "../scripts/benchmark-roleplay.mjs";
test("benchmark passes actual preceding replies, resets history across scenarios, uses only five fixed turns",async()=>{
 const seen=[],waits=[],checkpoints=[];
 const api={status:()=>({enabled:true}),evaluate:async b=>{seen.push(b);return {status:200,result:{reply:"پاسخ فرضی "+seen.length,turn:b.history.length+1,complete:b.history.length===2}};}};
 const report=await runRoleplayBenchmark({roleplay:api,wait:async ms=>waits.push(ms),clock:()=>100,checkpoint:async r=>checkpoints.push(r)});
 assert.equal(report.validStructured,5);assert.equal(report.quality,"pending human review");assert.equal(report.planned,5);assert.equal(report.baselineRun,49266535280);assert.equal(report.comparisonV2Run,49289629901);assert.deepEqual(report.results.map(x=>x.comparisonV2LatencyMs),[7624,6400,2807,2366,2508]);assert.deepEqual(report.results.map(x=>x.baselineLatencyMs),[3384,3996,2406,2382,2525]);assert.deepEqual(seen.map(x=>x.history.length),[0,1,2,0,1]);assert.equal(seen[1].history[0].reply,"پاسخ فرضی 1");assert.equal(seen[4].history[0].reply,"پاسخ فرضی 4");assert.ok(seen.every(x=>x.consent===true));assert.deepEqual(waits,[10100,10100,10100,10100]);assert.equal(checkpoints.length,5);assert.equal(cases.length,2);
});
test("benchmark stops immediately on failure and does not retry",async()=>{let calls=0;const api={status:()=>({enabled:true}),evaluate:async()=>{calls++;return {status:429,error:"local_limit"};}};const r=await runRoleplayBenchmark({roleplay:api,wait:async()=>{throw Error("unexpected retry");}});assert.equal(calls,1);assert.equal(r.attempted,1);assert.equal(r.validStructured,0);assert.equal(r.results[0].error,"local_limit");});
test("benchmark rejects incorrect completion and disabled adapter",async()=>{const roleplay={status:()=>({enabled:true}),evaluate:async()=>({status:200,result:{reply:"سلام",turn:1,complete:true}})};assert.equal((await runRoleplayBenchmark({roleplay})).results[0].status,502);await assert.rejects(runRoleplayBenchmark({roleplay:{status:()=>({enabled:false})}}));});
