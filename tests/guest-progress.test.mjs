import {test} from "node:test";
import assert from "node:assert/strict";
import {decodeGuestProgress,emptyGuestProgress,lessonKey} from "../src/lib/domain/guest-progress.ts";
const catalog={lessons:[{skillSlug:"communication",orderIndex:1},{skillSlug:"communication",orderIndex:2},{skillSlug:"time-focus",orderIndex:1}],scenarios:["boundary","priority"],goals:["balanced","focus"]};
test("guest progress round trip",()=>{const p={version:1,completed:["communication:1"],practiced:["boundary"],goal:"focus"};assert.deepEqual(decodeGuestProgress(JSON.stringify(p),catalog),p);});
test("invalid and oversized storage fail closed",()=>{for(const raw of [null,"{","null","[]",JSON.stringify({version:2,completed:[],practiced:[],goal:"focus"}),"x".repeat(16385)])assert.equal(decodeGuestProgress(raw,catalog),null);});
test("unknown IDs, duplicates and locked lesson gaps are ignored",()=>{const p={version:1,completed:["communication:2","time-focus:1","time-focus:1","unknown:1",4],practiced:["unknown","boundary","boundary"],goal:"unknown"};assert.deepEqual(decodeGuestProgress(JSON.stringify(p),catalog),{version:1,completed:["time-focus:1"],practiced:["boundary"],goal:"balanced"});});
test("empty progress and stable keys",()=>{assert.deepEqual(decodeGuestProgress(JSON.stringify(emptyGuestProgress()),catalog),emptyGuestProgress());assert.equal(lessonKey(catalog.lessons[1]),"communication:2");});
