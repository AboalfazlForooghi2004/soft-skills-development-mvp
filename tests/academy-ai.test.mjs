import {test} from "node:test";
import assert from "node:assert/strict";
import {MODEL,draftAcademyContent} from "../scripts/academy-ai.mjs";
const args={topic:"گوش دادن فعال",accountId:"a".repeat(32),token:"test-only",confirmFreePlan:true};
test("AI authoring is opt-in and uses the selected model with bounded output",async()=>{let calls=0;const request=async(url,init)=>{calls++;assert.ok(url.endsWith(MODEL));assert.equal(JSON.parse(init.body).max_tokens,1500);return Response.json({success:true,result:{response:"پیش نویس"}});};await assert.rejects(draftAcademyContent({...args,confirmFreePlan:false,request}));assert.equal(calls,0);assert.deepEqual(await draftAcademyContent({...args,request}),{model:MODEL,status:"draft",content:"پیش نویس"});assert.equal(calls,1);});
test("quota failure does not retry or pretend to generate content",async()=>{let calls=0;await assert.rejects(draftAcademyContent({...args,request:async()=>{calls++;return new Response("",{status:429});}}),/429/);assert.equal(calls,1);});
