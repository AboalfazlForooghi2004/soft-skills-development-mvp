import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,mkdir,rm,symlink} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createTestServer} from "../scripts/local-test-server.mjs";
const prefix="/soft-skills-development-mvp/";
async function setup(t){
 const directory=await mkdtemp(join(tmpdir(),"rooyesh-test-"));
 await writeFile(join(directory,"index.html"),"<h1>Rooyesh</h1>");
 await mkdir(join(directory,"_next"));await writeFile(join(directory,"_next","asset.js"),"test");
 const outside=await mkdtemp(join(tmpdir(),"rooyesh-outside-"));await writeFile(join(outside,"secret.txt"),"secret");await symlink(join(outside,"secret.txt"),join(directory,"link.txt"));
 let time=100000;
 const app=await createTestServer({directory,now:()=>time});
 const port=await app.listen();const origin="http://127.0.0.1:"+port;
 t.after(async()=>{app.server.closeAllConnections();await new Promise(r=>app.server.close(r));await rm(directory,{recursive:true,force:true});await rm(outside,{recursive:true,force:true});});
 const get=(path,cookie)=>fetch(origin+path,{redirect:"manual",headers:cookie?{cookie}:{}});
 const post=(path,code,extra={})=>fetch(origin+path,{method:"POST",redirect:"manual",headers:{origin,"content-type":"application/x-www-form-urlencoded",...extra},body:new URLSearchParams({code})});
 const login=async()=>{const res=await post("/_test/login",app.code);assert.equal(res.status,303);const header=res.headers.get("set-cookie");assert.match(header,/HttpOnly; SameSite=Strict/);return header.split(";")[0];};
 return {app,get,post,login,advance:n=>{time+=n}};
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
