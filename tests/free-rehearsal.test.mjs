import {test} from "node:test";
import assert from "node:assert/strict";
import {simulations} from "../src/lib/domain/simulation.ts";
import {businessSimulations} from "../src/lib/domain/business-simulation.ts";
import {rehearsalStage,validRehearsalAnswer,canFinishRehearsalStage} from "../src/lib/domain/free-rehearsal.ts";
test("all seven authored scenarios have independent rehearsal guidance for all 21 stages",()=>{const catalog=[...simulations,...businessSimulations];assert.equal(catalog.length,7);let count=0;for(const sim of catalog){for(let i=0;i<sim.turns.length;i++){const s=rehearsalStage(sim,i);assert.ok(s);assert.equal(s.prompt,sim.turns[i].prompt);assert.ok(s.checks.length>=2);assert.ok(sim.turns[i].options.some(o=>o.text===s.example&&o.feedback===s.explanation));count++;}assert.equal(rehearsalStage(sim,-1),null);assert.equal(rehearsalStage(sim,3),null);}assert.equal(count,21);});
test("free response validation bounds text without inferring quality",()=>{for(const x of [null,1,"", "          ","123456789","x".repeat(501)])assert.equal(validRehearsalAnswer(x),false);assert.equal(validRehearsalAnswer("1234567890"),true);assert.equal(validRehearsalAnswer("x".repeat(500)),true);});
test("review requires valid original and either valid final text or explicit keep",()=>{const a="پاسخ اولیه فرضی";assert.equal(canFinishRehearsalStage(a,"",false),false);assert.equal(canFinishRehearsalStage(a,"پاسخ نهایی فرضی",false),true);assert.equal(canFinishRehearsalStage(a,"",true),true);assert.equal(canFinishRehearsalStage("",a,true),false);});
