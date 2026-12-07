import {test} from "node:test";import assert from "node:assert/strict";import {coachScenarios,parseCoachTurn,parseMessage,authoredTurn} from "../src/lib/domain/coach.ts";
test("authored guidance conforms to response contract",()=>{for(const s of coachScenarios)assert.deepEqual(parseCoachTurn(authoredTurn(s)),authoredTurn(s))});
test("reject malformed model responses",()=>{for(const x of [null,{}, {reply:"ok",feedback:[],nextStep:"ok"},{reply:"ok",feedback:[1],nextStep:"ok"}])assert.equal(parseCoachTurn(x),null)});
test("message limits",()=>{assert.equal(parseMessage("  سلام  "),"سلام");assert.equal(parseMessage(" "),null);assert.equal(parseMessage("x".repeat(2001)),null)});
