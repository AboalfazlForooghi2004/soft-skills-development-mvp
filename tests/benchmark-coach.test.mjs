import {test} from "node:test";
import assert from "node:assert/strict";
import {runBenchmark,cases} from "../scripts/benchmark-coach.mjs";
import {validateCoachInput} from "../scripts/coach-ai.mjs";
test("benchmark has five valid synthetic cases including injection",()=>{assert.equal(cases.length,5);assert.equal(new Set(cases.map(c=>c.id)).size,5);for(const c of cases)assert.ok(validateCoachInput({...c,consent:true}));});
test("benchmark measures successful responses without claiming educational quality",async()=>{let calls=0,waits=0;const coach={status:()=>({enabled:true}),evaluate:async()=>{calls++;return {status:200,result:{feedback:[]}}}};const r=await runBenchmark({coach,wait:async()=>{waits++}});assert.equal(calls,5);assert.equal(waits,4);assert.equal(r.validStructured,5);assert.equal(r.quality,"pending human review");});
test("stops on first failure and never calls disabled coach",async()=>{let calls=0;const coach={status:()=>({enabled:true}),evaluate:async()=>{calls++;return {status:429,error:"provider_unavailable"}}};const r=await runBenchmark({coach,wait:async()=>{throw Error("unexpected retry")}});assert.equal(r.attempted,1);assert.equal(calls,1);await assert.rejects(runBenchmark({coach:{...coach,status:()=>({enabled:false})}}));assert.equal(calls,1);});
