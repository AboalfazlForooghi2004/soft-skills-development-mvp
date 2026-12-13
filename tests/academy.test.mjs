import {test} from "node:test";
import assert from "node:assert/strict";
import {academyUnits,evaluateAcademyAnswer} from "../src/lib/domain/academy.ts";
test("all fifteen units have a measurable objective and valid knowledge check",()=>{assert.equal(Object.keys(academyUnits).length,15);for(const track of ["communication","time-focus","emotional-intelligence"])for(let i=1;i<=5;i++){const u=academyUnits[track+":"+i];assert.ok(u.objective&&u.question&&u.explanation);assert.equal(u.options.length,3);assert.equal(new Set(u.options).size,3);assert.ok(u.correct>=0&&u.correct<3);assert.equal(u.level,i<=2?"foundation":i<=4?"applied":"integration");}});
test("correct and incorrect answers are distinguished",()=>{for(const [key,u] of Object.entries(academyUnits)){assert.equal(evaluateAcademyAnswer(key,u.correct).correct,true);assert.equal(evaluateAcademyAnswer(key,(u.correct+1)%3).correct,false);}});
test("reject invalid choices and inherited keys",()=>{for(const choice of [null,"0",NaN,-1,3,1.2])assert.equal(evaluateAcademyAnswer("communication:1",choice),null);assert.equal(evaluateAcademyAnswer("unknown",0),null);assert.equal(evaluateAcademyAnswer("__proto__",0),null);});
