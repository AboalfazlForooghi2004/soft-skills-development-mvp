// API-only invite pilot for the existing GitHub Pages frontend; no transcript persistence.
export const SITE_ORIGIN="https://aboalfazlforooghi2004.github.io";
import {createRoleplay,validateRoleplayInput} from "../scripts/roleplay-ai.mjs";
import {validateSessionReview} from "../scripts/session-coach.mjs";
const MAX_TOTAL=25,MAX_INVITE=5;
const json=(status,data)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
export function parseConfig(raw,now=Date.now()){
 try{const x=JSON.parse(raw);if(!x||!Number.isSafeInteger(x.expires)||x.expires<=now||x.expires>now+7*86400000||!Array.isArray(x.hashes)||x.hashes.length<1||x.hashes.length>5||new Set(x.hashes).size!==x.hashes.length||!x.hashes.every(h=>typeof h==="string"&&/^[a-f0-9]{64}$/.test(h)))return null;return x;}catch{return null;}
}
export async function inviteHash(code){
 if(typeof code!=="string"||!/^ry_[A-Za-z0-9_-]{32}$/.test(code))return null;
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code))),b=>b.toString(16).padStart(2,"0")).join("");
}
export function allowance(record,hash,now,consume){
 const r=record??{total:0,invites:{}};
 const used=r.invites[hash]?.used??0,last=r.invites[hash]?.last??0;
 const remaining=Math.max(0,Math.min(MAX_TOTAL-r.total,MAX_INVITE-used));
 if(!consume)return {status:200,remaining,record:r};
 if(!remaining||now-last<10000)return {status:429,remaining,record:r};
 return {status:200,remaining:remaining-1,record:{total:r.total+1,invites:{...r.invites,[hash]:{used:used+1,last:now}}}};
}
export class PilotBudget {
 constructor(state){this.state=state;}
 async fetch(request){
  const {hash,consume}=await request.json();
  if(!/^[a-f0-9]{64}$/.test(hash)||typeof consume!=="boolean")return json(400,{error:"invalid_input"});
  // One singleton and a storage transaction: no isolate/restart budget reset.
  const result=await this.state.storage.transaction(async txn=>{
   const out=allowance(await txn.get("budget-v1"),hash,Date.now(),consume);
   if(consume&&out.status===200)await txn.put("budget-v1",out.record);
   return {status:out.status,remaining:out.remaining};
  });
  return json(result.status,{remaining:result.remaining});
 }
}
async function boundedJSON(request,limit=32768){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get("content-type")??"")||!request.body)throw Error("body");
 const reader=request.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Error("large");}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
}
export function createPilotHandler({now=Date.now,provider=fetch}={}){
 async function handle(request,env){
  const url=new URL(request.url);
  if(!["/_pilot/status","/_pilot/roleplay","/_pilot/roleplay-review"].includes(url.pathname))return json(404,{error:"not_found"});
  if(request.headers.get("origin")!==SITE_ORIGIN)return json(403,{error:"origin"});
  if(request.method==="OPTIONS"){
   const headers=(request.headers.get("access-control-request-headers")??"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
   if(request.headers.get("access-control-request-method")!=="POST"||headers.some(x=>!["authorization","content-type"].includes(x)))return json(403,{error:"preflight"});
   return new Response(null,{status:204,headers:{"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Max-Age":"300","Cache-Control":"no-store"}});
  }
  if(request.method!=="POST")return json(405,{error:"method"});
  const cfg=parseConfig(env.ROOYESH_PILOT_CONFIG,now());
  if(!cfg||!env.BUDGET||! /^[a-f0-9]{32}$/i.test(env.CLOUDFLARE_ACCOUNT_ID??"")||!env.CLOUDFLARE_API_TOKEN)return json(503,{error:"disabled"});
  const auth=request.headers.get("authorization")??"",hash=await inviteHash(auth.startsWith("Bearer ")?auth.slice(7):"");
  if(!hash||!cfg.hashes.includes(hash))return json(401,{error:"invite"});
  const isStatus=url.pathname==="/_pilot/status",isReview=url.pathname==="/_pilot/roleplay-review";
  let body;
  try{body=await boundedJSON(request);}catch{return json(400,{error:"invalid_input"});}
  if(!isStatus&&!(isReview?validateSessionReview(body):validateRoleplayInput(body)))return json(400,{error:"invalid_input"});
  try{
   const stub=env.BUDGET.get(env.BUDGET.idFromName("rooyesh-pilot-global-v1"));
   const limit=await stub.fetch("https://budget.internal/claim",{method:"POST",body:JSON.stringify({hash,consume:!isStatus})});
   const data=await limit.json();
   if(!Number.isInteger(data.remaining)||data.remaining<0||data.remaining>5)return json(503,{error:"disabled"});
   if(limit.status!==200)return json(limit.status===429?429:503,{error:"local_limit",remaining:data.remaining});
   if(isStatus)return json(200,{enabled:true,remaining:data.remaining});
   // The durable budget is authoritative. Reuse the proven REST adapter once per request.
   const api=createRoleplay({accountId:env.CLOUDFLARE_ACCOUNT_ID,token:env.CLOUDFLARE_API_TOKEN,confirmFreePlan:true,request:provider,now});
   const out=await (isReview?api.review(body):api.evaluate(body));
   return json(out.status,out.result??{error:out.error});
  }catch{return json(503,{error:"unavailable"});}
 }
 // CORS is a browser boundary, not authentication. Invite and durable quota remain mandatory.
 return async function withCors(request,env){
  const response=await handle(request,env).catch(()=>json(503,{error:"unavailable"}));
  const headers=new Headers(response.headers);headers.set("Vary","Origin");
  if(request.headers.get("origin")===SITE_ORIGIN)headers.set("Access-Control-Allow-Origin",SITE_ORIGIN);
  return new Response(response.body,{status:response.status,headers});
 };
}
export default {fetch:createPilotHandler()};
