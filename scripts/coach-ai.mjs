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
 return {scenario:sim,turn:input.turn,answer,labels:sim.criterionLabels??criteria,constraint:guidance.constraint,focus:guidance.focus[input.turn]};
}
export function validateCoachOutput(raw,input){
 if(typeof raw!=="string"||raw.length>10000)return null;
 try{
  const v=JSON.parse(raw);
  if(!v||!Array.isArray(v.feedback)||v.feedback.length<1||v.feedback.length>2)return null;
  const seen=new Set(),feedback=[];
  for(const item of v.feedback){
   if(!item||!Object.hasOwn(input.labels,item.criterion)||seen.has(item.criterion))return null;
   if(item.evidence!==null&&(typeof item.evidence!=="string"||!item.evidence.trim()||item.evidence.length>200||!input.answer.includes(item.evidence)))return null;
   if(typeof item.observation!=="string"||!item.observation.trim()||item.observation.length>320||!/[\u0600-\u06ff]/u.test(item.observation)||typeof item.suggestion!=="string"||!item.suggestion.trim()||item.suggestion.length>320||!/[\u0600-\u06ff]/u.test(item.suggestion))return null;
   seen.add(item.criterion);feedback.push({criterion:item.criterion,evidence:item.evidence,observation:item.observation,suggestion:item.suggestion});
  }
  return {model:COACH_MODEL,promptVersion:COACH_PROMPT_VERSION,feedback};
 }catch{return null;}
}
export function createCoach({accountId,token,confirmFreePlan=false,request=fetch,now=Date.now,maxRequests=5}={}){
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
    body:JSON.stringify({model:COACH_MODEL,messages:[{role:"system",content:COACH_SYSTEM},{role:"user",content:JSON.stringify({context:input.scenario.context,prompt:input.scenario.turns[input.turn].prompt,rubric:input.labels,teachingConstraint:input.constraint,stageObjective:input.focus,answer:input.answer})}],max_tokens:1200,temperature:0.2,stream:false}),signal:AbortSignal.timeout(45000)});
   if(!response.ok)return {status:response.status===429?429:502,error:"provider_unavailable"};
   const raw=await response.json();
   const content=raw.choices?.[0]?.message?.content??raw.result?.choices?.[0]?.message?.content;
   const result=validateCoachOutput(content,input);
   const usage=raw.usage??raw.result?.usage;
   const tokens={};for(const key of ["prompt_tokens","completion_tokens","total_tokens"]){if(Number.isSafeInteger(usage?.[key])&&usage[key]>=0)tokens[key]=usage[key];}
   return result?{status:200,result,usage:Object.keys(tokens).length?tokens:null}:{status:502,error:"invalid_feedback"};
  }catch{return {status:502,error:"provider_unavailable"};}finally{busy=false;}
 }
 return {status,evaluate};
}
