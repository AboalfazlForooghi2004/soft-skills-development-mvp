// Local test only: no credentials or provider requests in the public frontend.
import {simulations,criteria} from "../src/lib/domain/simulation.ts";
import {businessSimulations} from "../src/lib/domain/business-simulation.ts";
import {coachGuidance,COACH_SYSTEM,COACH_PROMPT_VERSION} from "./coach-guidance.mjs";
export {COACH_PROMPT_VERSION};
export const COACH_MODEL="@cf/openai/gpt-oss-120b";
const catalog=[...simulations,...businessSimulations];
export function validateCoachInput(input){
 if(!input||typeof input!=="object"||Array.isArray(input)||input.consent!==true)return null;
 const sim=catalog.find(s=>s.id===input.scenarioId);
 if(!sim||!Number.isInteger(input.turn)||input.turn<0||input.turn>=sim.turns.length||typeof input.answer!=="string")return null;
 const answer=input.answer.trim();
 if(answer.length<10||answer.length>500)return null;
 const guidance=coachGuidance[sim.id];
 if(!guidance||!guidance.focus[input.turn])return null;
 const labels=sim.criterionLabels??criteria;
 const stageLabels=sim.id==="lab-boundary-v1"&&input.turn===0?Object.fromEntries(Object.entries(labels).filter(([key])=>key==="clarity"||key==="empathy")):labels;
 return {scenario:sim,turn:input.turn,answer,labels:stageLabels,constraint:guidance.constraint,focus:guidance.focus[input.turn]};
}
// Accept only a complete JSON object, optionally wrapped in one Markdown JSON fence.
// Never extract arbitrary fragments or repair invented evidence.
export function inspectCoachOutput(raw,input){
 const reject=reason=>({result:null,reason});
 if(typeof raw!=="string")return reject("missing_content");
 if(raw.length>10000)return reject("content_too_large");
 let text=raw.trim();
 if(!text)return reject("empty_content");
 const fenced=text.match(/^\x60\x60\x60(?:json)?[\t ]*\r?\n([\s\S]*?)\r?\n\x60\x60\x60$/i);
 if(fenced)text=fenced[1].trim();
 let v;
 try{v=JSON.parse(text);}catch{return reject("invalid_json");}
 if(!v||typeof v!=="object"||Array.isArray(v)||!Array.isArray(v.feedback))return reject("invalid_shape");
 if(v.feedback.length<1||v.feedback.length>3)return reject("feedback_count");
 const seen=new Set(),feedback=[];
 for(const item of v.feedback){
  if(!item||typeof item!=="object"||Array.isArray(item))return reject("invalid_item");
  if(typeof item.criterion!=="string"||!Object.hasOwn(input.labels,item.criterion))return reject("unknown_criterion");
  if(seen.has(item.criterion))return reject("duplicate_criterion");
  if(item.evidence!==null&&(typeof item.evidence!=="string"||!item.evidence.trim()||item.evidence.length>200||!input.answer.includes(item.evidence)))return reject("invalid_evidence");
  for(const key of ["observation","suggestion"]){
   const value=item[key];
   if(typeof value!=="string"||!value.trim()||value.length>500)return reject("invalid_"+key);
   if(!/[\u0600-\u06ff]/u.test(value))return reject("non_persian_"+key);
  }
  seen.add(item.criterion);feedback.push({criterion:item.criterion,evidence:item.evidence,observation:item.observation,suggestion:item.suggestion});
 }
 return {result:{model:COACH_MODEL,promptVersion:COACH_PROMPT_VERSION,feedback},reason:null};
}
export function validateCoachOutput(raw,input){return inspectCoachOutput(raw,input).result;}
export function createCoach({accountId,token,confirmFreePlan=false,request=fetch,now=Date.now,maxRequests=5,onInvalidContent=null}={}){
 const enabled=confirmFreePlan===true&&/^[a-f0-9]{32}$/i.test(accountId??"")&&typeof token==="string"&&token.length>0;
 const limit=Math.min(5,Math.max(1,Number.isInteger(maxRequests)?maxRequests:5));
 let day="",used=0,busy=false,last=-Infinity;
 function status(){const current=new Date(now()).toISOString().slice(0,10);if(current!==day){day=current;used=0;}return {enabled,remaining:enabled?limit-used:0,model:COACH_MODEL};}
 async function evaluate(body){
  const input=validateCoachInput(body);
  if(!input)return {status:400,error:"invalid_input"};
  const s=status();
  if(!s.enabled)return {status:503,error:"disabled"};
  if(!s.remaining||busy||now()-last<10000)return {status:429,error:"local_limit"};
  used++;busy=true;last=now();
  try{
   const response=await request("https://api.cloudflare.com/client/v4/accounts/"+accountId+"/ai/v1/chat/completions",{
    method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({model:COACH_MODEL,messages:[{role:"system",content:COACH_SYSTEM},{role:"user",content:JSON.stringify({context:input.scenario.context,prompt:input.scenario.turns[input.turn].prompt,rubric:input.labels,teachingConstraint:input.constraint,stageObjective:input.focus,answer:input.answer})}],max_tokens:1600,temperature:0.2,response_format:{type:"json_object"},stream:false}),signal:AbortSignal.timeout(45000)});
   if(!response.ok)return {status:response.status===429?429:502,error:"provider_unavailable",diagnostics:{providerStatus:response.status,reason:"provider_http_error"}};
   let raw;try{raw=await response.json();}catch{return {status:502,error:"provider_unavailable",diagnostics:{providerStatus:response.status,reason:"invalid_provider_json"}};}
   const choice=raw?.choices?.[0]??raw?.result?.choices?.[0];
   const content=choice?.message?.content;
   const inspected=inspectCoachOutput(content,input);
   const finishReason=["stop","length","content_filter","tool_calls","function_call"].includes(choice?.finish_reason)?choice.finish_reason:null;
   const diagnostics={providerStatus:response.status,finishReason,contentLength:typeof content==="string"?content.length:null,reason:inspected.reason};
   const usage=raw?.usage??raw?.result?.usage;
   const tokens={};for(const key of ["prompt_tokens","completion_tokens","total_tokens"]){if(Number.isSafeInteger(usage?.[key])&&usage[key]>=0)tokens[key]=usage[key];}
   const tokenUsage=Object.keys(tokens).length?tokens:null;
   // Only the synthetic benchmark installs this callback. Never enable it in the local user-facing server.
   if(!inspected.result&&typeof onInvalidContent==="function"&&typeof content==="string"){try{onInvalidContent(content.slice(0,2500));}catch{/* Diagnostic failure must not change result. */}}
   return inspected.result&&(!finishReason||finishReason==="stop")?{status:200,result:inspected.result,usage:tokenUsage,diagnostics}:{status:502,error:"invalid_feedback",usage:tokenUsage,diagnostics:{...diagnostics,reason:finishReason==="length"?"output_truncated":finishReason&&finishReason!=="stop"?"unexpected_finish_reason":inspected.reason}};
  }catch(e){return {status:502,error:"provider_unavailable",diagnostics:{reason:e?.name==="TimeoutError"?"timeout":"network_or_provider_error"}};}finally{busy=false;}
 }
 return {status,evaluate};
}
