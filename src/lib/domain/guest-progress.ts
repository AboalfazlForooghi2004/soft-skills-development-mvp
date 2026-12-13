export const GUEST_PROGRESS_KEY = "rooyesh.guest-progress.v1";
export type GuestProgress={version:1;completed:string[];practiced:string[];goal:string};
export type GuestCatalog={lessons:readonly {skillSlug:string;orderIndex:number}[];scenarios:readonly string[];goals:readonly string[]};
export const lessonKey=(lesson:{skillSlug:string;orderIndex:number})=>lesson.skillSlug+":"+lesson.orderIndex;
export function emptyGuestProgress():GuestProgress{return {version:1,completed:[],practiced:[],goal:"balanced"};}
export function decodeGuestProgress(raw:string|null,catalog:GuestCatalog):GuestProgress|null{
 if(raw===null||raw.length>16384)return null;
 try{
  const v=JSON.parse(raw);
  if(!v||v.version!==1||!Array.isArray(v.completed)||!Array.isArray(v.practiced)||typeof v.goal!=="string")return null;
  const requested=new Set(v.completed.filter((x:unknown)=>typeof x==="string"));
  const completed:string[]=[];
  for(const track of new Set(catalog.lessons.map(l=>l.skillSlug))){
   for(const l of catalog.lessons.filter(l=>l.skillSlug===track).sort((a,b)=>a.orderIndex-b.orderIndex)){
    const key=lessonKey(l);
    if(!requested.has(key))break;
    completed.push(key);
   }
  }
  return {version:1,completed,practiced:catalog.scenarios.filter(id=>v.practiced.includes(id)),goal:catalog.goals.includes(v.goal)?v.goal:"balanced"};
 }catch{return null;}
}
