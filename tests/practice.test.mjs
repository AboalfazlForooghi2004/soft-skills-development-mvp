import {test} from "node:test";import assert from "node:assert/strict";import {scenarios,evaluateChoice} from "../src/lib/domain/practice.ts";
test("each scenario has distinct choices and one suggested response",()=>{for(const s of scenarios){assert.equal(new Set(s.options.map(o=>o.id)).size,s.options.length);assert.equal(s.options.filter(o=>o.recommended).length,1)}});
test("reject unknown choice and return authored feedback",()=>{assert.equal(evaluateChoice(scenarios[0],"unknown"),null);assert.equal(evaluateChoice(scenarios[0],"b").recommended,true)});
