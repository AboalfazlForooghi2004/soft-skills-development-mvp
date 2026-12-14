// Local-only, bounded three-turn roleplay. No transcript persistence.
import {simulations} from "../src/lib/domain/simulation.ts";
import {businessSimulations} from "../src/lib/domain/business-simulation.ts";
import {COACH_MODEL} from "./coach-ai.mjs";
import {roleplayRoles,roleplaySystem} from "./roleplay-guidance.mjs";
import {validateSessionReview,sessionReviewMessages,inspectSessionReview,SESSION_COACH_VERSION} from "./session-coach.mjs";
const catalog=[...simulations,...businessSimulations];
export const ROLEPLAY_VERSION="2.1";
export function validateRoleplayInput(body){
 if(!body||body.consent!==true||!Array.isArray(body.history)||body.history.length>2)return null;
 const scenario=catalog.find(s=>s.id===body.scenarioId);
 const valid=(v,min,max)=>typeof v==="string"&&v.trim().length>=min&&v.length<=max;
 if(!scenario||!Object.hasOwn(roleplayRoles,scenario.id)||!valid(body.answer,10,500))return null;
 const history=[];
 for(const item of body.history){
  if(!item||!valid(item.answer,10,500)||!valid(item.reply,1,500))return null;
  history.push({answer:item.answer.trim(),reply:item.reply.trim()});
 }
 return {scenario,history,answer:body.answer.trim(),turn:history.length};
}
export function parseRoleplayReply(content){
 if(typeof content!=="string"||content.length>4000)return null;
 try{const x=JSON.parse(content);if(!x||Object.keys(x).length!==1||typeof x.reply!=="string"||!x.reply.trim()||x.reply.length>500||!/[\u0600-\u06ff]/u.test(x.reply))return null;return x.reply.trim();}catch{return null;}
}
// Targeted regression checks only: not a general semantic or safety verifier.
export function inspectRoleplayReply(content,input){
 const reply=parseRoleplayReply(content);
 if(!reply)return {reply:null,reason:"invalid_reply"};
 const normalized=reply.replace(/[\u200c\u200f\u200e]/g," ").replace(/ي/g,"ی").replace(/ك/g,"ک");
 if(input.turn===2&&(/[?؟]/u.test(normalized)||/(?:لطفا[ً]?[\s،]+)?(?:بگویید|بگو|پاسخ دهید|جواب بدهید|جواب بده)(?:\s|$)/u.test(normalized)))return {reply:null,reason:"final_turn_requests_reply"};
 // Reproduce the observed boundary role swap without claiming to detect all swaps.
 if(input.scenario.id==="lab-boundary-v1"&&/(?:بیست|۲۰|٢٠|20)\s*دقیقه[^.!؟?\n]{0,40}(?:می\s*(?:توانم|تونم)|وقت\s*دارم|اختصاص\s*(?:می\s*دهم|میدهم|بدم))/u.test(normalized))return {reply:null,reason:"boundary_capacity_role_swap"};
 // Narrow checks for failures from the v2 live synthetic fixtures, not a semantic classifier.
 if(input.scenario.id==="lab-boundary-v1"&&/کدام\s+بخش\s+برای\s+شما\s+ضروری/u.test(normalized))return {reply:null,reason:"boundary_need_role_swap"};
 if(input.scenario.id==="business-negotiation-v1"&&/(?:برآورد(?:ی)?[^.!؟?\n]{0,40}(?:بدهیم|ارائه\s+دهیم)|(?:فهرست|جزئیات)[^.!؟?\n]{0,100}خروجی\s*های\s+مورد\s+انتظار[^.!؟?\n]{0,100}(?:برای\s+ما|برایمان)[^.!؟?\n]{0,30}(?:بفرستید|آماده\s+کنید))/u.test(normalized))return {reply:null,reason:"negotiation_estimate_role_swap"};
 return {reply,reason:null};
}
export function createRoleplay({accountId,token,confirmFreePlan=false,request=fetch,now=Date.now}={}){
 const enabled=confirmFreePlan===true&&/^[a-f0-9]{32}$/i.test(accountId??"")&&typeof token==="string"&&token.length>0;
 let used=0,day="",busy=false,last=-Infinity;
 function status(){const d=new Date(now()).toISOString().slice(0,10);if(d!==day){day=d;used=0;}return {enabled,remaining:enabled?Math.max(0,5-used):0,model:COACH_MODEL};}
 async function evaluate(body){
  const input=validateRoleplayInput(body);if(!input)return {status:400,error:"invalid_input"};
  return run(input,false);
 }
 async function review(body){
  const input=validateSessionReview(body);if(!input)return {status:400,error:"invalid_input"};
  return run(input,true);
 }
 // Both endpoints share the same in-process budget, cooldown and lock.
 async function run(input,isReview){
  const s=status();if(!s.enabled)return {status:503,error:"disabled"};
  if(!s.remaining||busy||now()-last<10000)return {status:429,error:"local_limit"};
  used++;busy=true;last=now();
  try{
   const response=await request("https://api.cloudflare.com/client/v4/accounts/"+accountId+"/ai/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({model:COACH_MODEL,messages:isReview?sessionReviewMessages(input):[{role:"system",content:roleplaySystem(input)},{role:"user",content:JSON.stringify({history:input.history.map(h=>({learner_said:h.answer,counterpart_said:h.reply})),latest_learner_message:input.answer})}],max_tokens:isReview?1600:1000,temperature:0.2,response_format:{type:"json_object"},stream:false}),signal:AbortSignal.timeout(45000)});
   if(!response.ok)return {status:response.status===429?429:502,error:"provider_unavailable",diagnostics:{providerStatus:response.status,reason:"provider_http_error"}};
   let raw;try{raw=await response.json();}catch{return {status:502,error:"provider_unavailable",diagnostics:{providerStatus:response.status,reason:"invalid_provider_json"}};}
   const choice=raw?.choices?.[0]??raw?.result?.choices?.[0];
   const feedback=isReview?inspectSessionReview(choice?.message?.content,input):null;
   const inspected=isReview?{reply:null,reason:feedback?null:"invalid_session_feedback"}:inspectRoleplayReply(choice?.message?.content,input),reply=inspected.reply;
   const finishReason=["stop","length","content_filter","tool_calls","function_call"].includes(choice?.finish_reason)?choice.finish_reason:null;
   const usageRaw=raw?.usage??raw?.result?.usage,tokens={};for(const key of ["prompt_tokens","completion_tokens","total_tokens"]){if(Number.isSafeInteger(usageRaw?.[key])&&usageRaw[key]>=0)tokens[key]=usageRaw[key];}
   const usage=Object.keys(tokens).length?tokens:null,diagnostics={providerStatus:response.status,finishReason,contentLength:typeof choice?.message?.content==="string"?choice.message.content.length:null,reason:finishReason==="length"?"output_truncated":choice?.finish_reason&&choice.finish_reason!=="stop"?"unexpected_finish_reason":inspected.reason};
   if((isReview?!feedback:!reply)||(choice?.finish_reason&&choice.finish_reason!=="stop"))return {status:502,error:"invalid_reply",usage,diagnostics};
   return {status:200,result:isReview?{...feedback,model:COACH_MODEL,version:SESSION_COACH_VERSION}:{reply,turn:input.turn+1,complete:input.turn===2,model:COACH_MODEL},usage,diagnostics};
  }catch(e){return {status:502,error:"provider_unavailable",diagnostics:{reason:e?.name==="TimeoutError"?"timeout":"network_or_provider_error"}};}finally{busy=false;}
 }
 return {status,evaluate,review};
}
