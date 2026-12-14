import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,mkdir,rm,symlink} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createTestServer} from "../scripts/local-test-server.mjs";
const prefix="/soft-skills-development-mvp/";
async function setup(t,coach=null,roleplay=null){
 const directory=await mkdtemp(join(tmpdir(),"rooyesh-test-"));
 await writeFile(join(directory,"index.html"),"<h1>Rooyesh</h1>");
 await mkdir(join(directory,"_next"));await writeFile(join(directory,"_next","asset.js"),"test");
 const outside=await mkdtemp(join(tmpdir(),"rooyesh-outside-"));await writeFile(join(outside,"secret.txt"),"secret");await symlink(join(outside,"secret.txt"),join(directory,"link.txt"));
 let time=100000;
 const app=await createTestServer({directory,now:()=>time,coach,roleplay});
 const port=await app.listen();const origin="http://127.0.0.1:"+port;
 t.after(async()=>{app.server.closeAllConnections();await new Promise(r=>app.server.close(r));await rm(directory,{recursive:true,force:true});await rm(outside,{recursive:true,force:true});});
 const get=(path,cookie)=>fetch(origin+path,{redirect:"manual",headers:cookie?{cookie}:{}});
 const post=(path,code,extra={})=>fetch(origin+path,{method:"POST",redirect:"manual",headers:{origin,"content-type":"application/x-www-form-urlencoded",...extra},body:new URLSearchParams({code})});
 const login=async()=>{const res=await post("/_test/login",app.code);assert.equal(res.status,303);const header=res.headers.get("set-cookie");assert.match(header,/HttpOnly; SameSite=Strict/);return header.split(";")[0];};
 return {app,get,post,login,origin,advance:n=>{time+=n}};
}
test("local test server protects preview and assets and supports logout",async t=>{
 const {app,get,post,login}=await setup(t);assert.equal(app.server.address().address,"127.0.0.1");
 assert.equal((await get(prefix)).headers.get("location"),"/_test/login");
 assert.equal((await get(prefix+"_next/asset.js")).status,303);
 const cookie=await login();assert.equal(await (await get(prefix,cookie)).text(),"<h1>Rooyesh</h1>");
 assert.equal((await get(prefix+"_next/asset.js",cookie)).status,200);
 assert.equal((await get("/_test/session",cookie)).status,200);
 assert.equal((await get(prefix+"link.txt",cookie)).status,404);
 assert.equal((await get(prefix+"missing.txt",cookie)).status,404);
 assert.equal((await post("/_test/logout","",{cookie})).status,303);
 assert.equal((await get(prefix,cookie)).status,303);
});
test("rejects foreign origin and rate limits failed codes",async t=>{
 const {app,post,advance}=await setup(t);
 assert.equal((await post("/_test/login",app.code,{origin:"http://example.test"})).status,403);
 for(let i=0;i<5;i++)assert.equal((await post("/_test/login","wrong")).status,401);
 assert.equal((await post("/_test/login",app.code)).status,429);
 advance(60001);assert.equal((await post("/_test/login",app.code)).status,303);
});
test("session expiry and rotation reject stale tokens",async t=>{
 const {get,login,advance}=await setup(t);const first=await login();const second=await login();
 assert.equal((await get(prefix,first)).status,303);assert.equal((await get(prefix,second)).status,200);
 advance(3600001);assert.equal((await get(prefix,second)).status,303);
});

test("coach endpoint requires valid session and same origin; disabled by default",async t=>{const {origin,get,login}=await setup(t);const cookie=await login();const send=(headers={})=>fetch(origin+"/_test/coach",{method:"POST",redirect:"manual",headers:{origin,"content-type":"application/json",...headers},body:"{}"});assert.equal((await send()).status,401);assert.equal((await send({cookie,origin:"http://example.test"})).status,403);assert.equal((await send({cookie})).status,503);assert.equal((await (await get("/_test/coach",cookie)).json()).enabled,false);});
test("authorized coach requests reach only the injected adapter",async t=>{let count=0;const coach={status:()=>({enabled:true,remaining:1}),evaluate:async body=>{count++;assert.equal(body.consent,true);return {status:200,result:{model:"mock",feedback:[]}};}};const {origin,login,get}=await setup(t,coach);const cookie=await login();assert.equal((await (await get("/_test/coach",cookie)).json()).enabled,true);const r=await fetch(origin+"/_test/coach",{method:"POST",headers:{origin,cookie,"content-type":"application/json"},body:JSON.stringify({consent:true})});assert.equal(r.status,200);assert.equal(count,1);});

test("roleplay endpoint is local authenticated and disabled by default",async t=>{const {origin,login,get}=await setup(t);const cookie=await login();const send=(headers={})=>fetch(origin+"/_test/roleplay",{method:"POST",redirect:"manual",headers:{origin,"content-type":"application/json",...headers},body:"{}"});assert.equal((await send()).status,401);assert.equal((await send({cookie,origin:"http://example.test"})).status,403);assert.equal((await send({cookie})).status,503);assert.equal((await (await get("/_test/roleplay",cookie)).json()).enabled,false);});

test("roleplay accepts bounded multi-turn UTF-8 body larger than single coach request limit",async t=>{let called=0;const roleplay={status:()=>({enabled:true,remaining:1}),evaluate:async body=>{called++;assert.equal(body.history.length,2);return {status:200,result:{reply:"پایان",turn:3,complete:true}};}};const {origin,login}=await setup(t,null,roleplay);const cookie=await login();const a="الف".repeat(160);const body={scenarioId:"lab-boundary-v1",consent:true,answer:a,history:[{answer:a,reply:a},{answer:a,reply:a}]};assert.ok(Buffer.byteLength(JSON.stringify(body))>4096);const send=(data)=>fetch(origin+"/_test/roleplay",{method:"POST",headers:{origin,cookie,"content-type":"application/json"},body:JSON.stringify(data)});assert.equal((await send(body)).status,200);assert.equal((await send({...body,answer:"x".repeat(17000)})).status,413);assert.equal(called,1);});

test("session review endpoint requires session, same origin and enabled review method",async t=>{let called=0;const roleplay={status:()=>({enabled:true,remaining:1}),review:async body=>{called++;assert.equal(body.consent,true);return {status:200,result:{practice:"تمرین فرضی"}};}};const {origin,login}=await setup(t,null,roleplay);const cookie=await login();const send=(headers={})=>fetch(origin+"/_test/roleplay-review",{method:"POST",redirect:"manual",headers:{origin,"content-type":"application/json",...headers},body:JSON.stringify({consent:true})});assert.equal((await send()).status,401);assert.equal((await send({cookie,origin:"http://example.test"})).status,403);assert.equal((await send({cookie})).status,200);assert.equal(called,1);});
test("session review endpoint is disabled without review adapter",async t=>{const {origin,login}=await setup(t);const cookie=await login();assert.equal((await fetch(origin+"/_test/roleplay-review",{method:"POST",headers:{origin,cookie,"content-type":"application/json"},body:"{}"})).status,503);});
