import http from "node:http";
import { randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { realpath, stat, readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { pathToFileURL } from "node:url";

const PREFIX="/soft-skills-development-mvp";
const COOKIE="rooyesh_test_session";
const TTL=60*60*1000;
const hash=value=>createHash("sha256").update(value).digest();
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json",".txt":"text/plain; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".webp":"image/webp",".ico":"image/x-icon",".woff2":"font/woff2",".woff":"font/woff"};
const loginPage='<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ورود آزمایشی رویش</title><body><main><h1>محیط تست رویش</h1><p>فقط روی همین دستگاه، با کد تصادفی ترمینال وارد شوید. این حساب کاربری واقعی نیست.</p><form method="post" action="/_test/login"><label>کد ورود <input type="password" name="code" required autocomplete="off"></label> <button>ورود</button></form></main></body></html>';

export async function createTestServer({directory,code=randomBytes(18).toString("base64url"),now=Date.now,coach=null,roleplay=null}={}){
 if(typeof code!=="string"||code.length<24)throw new Error("Use a random code of at least 24 characters");
 const root=await realpath(directory);
 if(!(await stat(resolve(root,"index.html"))).isFile())throw new Error("Expected a built preview directory");
 const digest=hash(code);
 let session=null, failures=0, windowStart=now();
 const server=http.createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("X-Frame-Options","DENY");
  const send=(status,body,type="text/plain; charset=utf-8")=>{res.writeHead(status,{"Content-Type":type});res.end(body);};
  const redirect=(to)=>{res.writeHead(303,{Location:to});res.end();};
  try{
   const expected="127.0.0.1:"+server.address().port;
   if(req.headers.host!==expected)return send(403,"Invalid host");
   const url=new URL(req.url,"http://"+expected);
   if(url.origin!=="http://"+expected)return send(403,"Invalid origin");
   const cookie=req.headers.cookie?.split(";").map(s=>s.trim()).find(s=>s.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);
   const authorized=!!(session&&session.expires>now()&&cookie&&timingSafeEqual(hash(cookie),session.digest));
   if(req.method==="POST"){
    if(req.headers.origin!=="http://"+expected)return send(403,"Invalid origin");
    if(url.pathname==="/_test/coach"||url.pathname==="/_test/roleplay"||url.pathname==="/_test/roleplay-review"){
     const adapter=url.pathname==="/_test/coach"?coach:roleplay;
     if(!authorized)return send(401,"Not authorized");
     const json=(status,data)=>send(status,JSON.stringify(data),"application/json");
     const method=url.pathname==="/_test/roleplay-review"?"review":"evaluate";
     if(!adapter||typeof adapter[method]!=="function")return json(503,{error:"disabled"});
     if(!/^application\/json(?:;|$)/i.test(req.headers["content-type"]??""))return json(415,{error:"invalid_input"});
     const chunks=[];let length=0;
     for await(const chunk of req){length+=chunk.length;if(length>(url.pathname==="/_test/coach"?4096:url.pathname==="/_test/roleplay"?16384:32768))return json(413,{error:"invalid_input"});chunks.push(chunk);}
     let parsed;try{parsed=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{return json(400,{error:"invalid_input"});}
     const outcome=await adapter[method](parsed);
     return json(outcome.status,outcome.result??{error:outcome.error});
    }
    if(url.pathname==="/_test/logout"){
     if(!authorized)return send(401,"Not authorized");
     session=null;res.setHeader("Set-Cookie",COOKIE+"=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0");return redirect("/_test/login");
    }
    if(url.pathname!=="/_test/login")return send(404,"Not found");
    if(now()-windowStart>=60000){failures=0;windowStart=now();}
    if(failures>=5)return send(429,"Too many attempts");
    if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers["content-type"]??""))return send(415,"Unsupported content type");
    let body="",length=0;
    for await(const chunk of req){length+=chunk.length;if(length>1024){send(413,"Request too large");return;}body+=chunk.toString();}
    const submitted=new URLSearchParams(body).get("code")??"";
    if(!timingSafeEqual(hash(submitted),digest)){failures++;return send(401,"Invalid code");}
    failures=0;windowStart=now();const token=randomBytes(32).toString("base64url");
    session={digest:hash(token),expires:now()+TTL};
    res.setHeader("Set-Cookie",COOKIE+"="+token+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+TTL/1000);
    return redirect(PREFIX+"/");
   }
   if(req.method!=="GET"&&req.method!=="HEAD")return send(405,"Method not allowed");
   if(url.pathname==="/_test/login"){if(authorized)return redirect(PREFIX+"/");return send(200,req.method==="HEAD"?"":loginPage,"text/html; charset=utf-8");}
   if(!authorized)return redirect("/_test/login");
   if(url.pathname==="/"||url.pathname===PREFIX)return redirect(PREFIX+"/");
   if(url.pathname==="/_test/coach"&&req.method==="GET")return send(200,JSON.stringify(coach?.status()??{enabled:false,remaining:0}),"application/json");
   if(url.pathname==="/_test/roleplay"&&req.method==="GET")return send(200,JSON.stringify(roleplay?.status()??{enabled:false,remaining:0}),"application/json");
   if(url.pathname==="/_test/session")return send(200,JSON.stringify({authenticated:true,mode:"local-test"}),"application/json");
   if(!url.pathname.startsWith(PREFIX+"/"))return send(404,"Not found");
   const rel=decodeURIComponent(url.pathname.slice(PREFIX.length+1));
   if(rel.includes("\\")||rel.includes("\0")||rel.split("/").some(part=>part===".."||part.startsWith(".")))return send(404,"Not found");
   let file=resolve(root,rel||"index.html");
   if(!(file.startsWith(root+sep)))return send(404,"Not found");
   if((await stat(file).catch(()=>null))?.isDirectory())file=resolve(file,"index.html");
   const actual=await realpath(file).catch(()=>null);
   if(!actual||!actual.startsWith(root+sep)||!(await stat(actual)).isFile())return send(404,"Not found");
   const type=types[extname(actual)]??"application/octet-stream";
   return send(200,req.method==="HEAD"?"":await readFile(actual),type);
  }catch{if(!res.headersSent)send(400,"Request could not be processed");else res.end();}
 });
 server.requestTimeout=10000;
 server.headersTimeout=5000;
 return {server,code,listen:(port=0)=>new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",()=>{server.removeListener("error",reject);resolve(server.address().port);});})};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const directory=process.argv[2];if(!directory)throw new Error("Usage: node scripts/local-test-server.mjs <static-out-directory> [port]");
 let coach=null;
 if(process.env.ROOYESH_ENABLE_TEST_COACH==="yes"){
  const {createCoach}=await import("./coach-ai.mjs");
  coach=createCoach({accountId:process.env.CLOUDFLARE_ACCOUNT_ID,token:process.env.CLOUDFLARE_API_TOKEN,confirmFreePlan:process.env.ROOYESH_CONFIRMED_WORKERS_FREE==="yes"});
 }
 let roleplay=null;
 // Mutually exclusive modes preserve one five-request process budget.
 if(process.env.ROOYESH_ENABLE_TEST_ROLEPLAY==="yes"){
  if(coach)throw new Error("Enable only one live AI test mode per process");
  const {createRoleplay}=await import("./roleplay-ai.mjs");
  roleplay=createRoleplay({accountId:process.env.CLOUDFLARE_ACCOUNT_ID,token:process.env.CLOUDFLARE_API_TOKEN,confirmFreePlan:process.env.ROOYESH_CONFIRMED_WORKERS_FREE==="yes"});
 }
 const app=await createTestServer({directory,coach,roleplay});
 const port=await app.listen(Number(process.argv[3]??3000));
 console.log("Local test only: http://127.0.0.1:"+port+"/_test/login");
 console.log("Temporary test access code: "+app.code);
 console.log("Do not expose through a tunnel, reverse proxy, or public network. Restart revokes all sessions.");
}
