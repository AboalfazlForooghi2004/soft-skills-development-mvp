import type {Scenario} from "./practice";
export type ContentStatus="draft"|"review"|"published"|"archived";
export function nextStatus(status:string,action:string):ContentStatus|null{
  if(status==="draft"&&action==="submit")return "review";
  if(status==="review"&&action==="return")return "draft";
  if(status==="review"&&action==="publish")return "published";
  if(status==="published"&&action==="archive")return "archived";
  return null;
}
export function parseScenario(input:unknown):Scenario|null{
  if(!input||typeof input!=="object"||Array.isArray(input))return null;
  const s=input as Record<string,unknown>;
  const valid=(v:unknown,max:number):v is string=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=max;
  if(typeof s.id!=="string"||! /^[a-z][a-z0-9-]{1,63}$/.test(s.id)||!valid(s.title,120)||!valid(s.context,3000)||!Array.isArray(s.options)||s.options.length<2||s.options.length>5)return null;
  const options:Scenario["options"]=[];
  for(const entry of s.options){
    if(!entry||typeof entry!=="object"||Array.isArray(entry))return null;
    const o=entry as Record<string,unknown>;
    if(typeof o.id!=="string"||!/^[a-z0-9-]{1,32}$/.test(o.id)||!valid(o.text,1000)||!valid(o.feedback,2000)||typeof o.recommended!=="boolean")return null;
    options.push({id:o.id,text:o.text.trim(),feedback:o.feedback.trim(),recommended:o.recommended});
  }
  if(new Set(options.map(o=>o.id)).size!==options.length||options.filter(o=>o.recommended).length!==1)return null;
  return {id:s.id,title:s.title.trim(),context:s.context.trim(),options};
}
