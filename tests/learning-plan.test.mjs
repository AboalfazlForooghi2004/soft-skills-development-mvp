import {test} from "node:test";
import assert from "node:assert/strict";
import {buildLearningPlan,isGoalId} from "../src/lib/domain/learning-plan.ts";
const input={goalId:"balanced",assessmentCompleted:true,commScore:80,timeScore:45,eqScore:60,lessons:[{id:1,skillSlug:"communication",orderIndex:1,durationMinutes:5},{id:2,skillSlug:"time-focus",orderIndex:1,durationMinutes:8},{id:3,skillSlug:"time-focus",orderIndex:2,durationMinutes:8},{id:4,skillSlug:"emotional-intelligence",orderIndex:1,durationMinutes:7}],progress:[{lessonId:1,status:"in_progress"},{lessonId:2,status:"completed"},{lessonId:3,status:"locked"},{lessonId:4,status:"in_progress"}]};
test("balanced plan prioritizes lowest self assessment",()=>assert.equal(buildLearningPlan(input)[0].track,"time-focus"));
test("goal overrides assessment order and no locked lesson recommended",()=>{const p=buildLearningPlan({...input,goalId:"meetings"});assert.equal(p[0].track,"communication");assert.equal(p.find(x=>x.track==="time-focus").nextLessonId,null)});
test("goal validation",()=>{assert.equal(isGoalId("stress"),true);assert.equal(isGoalId("unknown"),false)});
