export const GUEST_PROGRESS_KEY = "rooyesh.guest-progress.v1";
export type GuestProgress={version:1;completed:string[];practiced:string[];goal:string;journal?:JournalWeek[]};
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
  const result:GuestProgress={version:1,completed,practiced:catalog.scenarios.filter(id=>v.practiced.includes(id)),goal:catalog.goals.includes(v.goal)?v.goal:"balanced"};
  if(Array.isArray(v.journal))result.journal=validateJournal(v.journal,catalog.goals);
  return result;
 }catch{return null;}
}

export const JOURNAL_LIMIT=12;
export const journalTasks=["learn","practice","apply"] as const;
export type JournalTask=typeof journalTasks[number];
export const journalOutcomes=["helpful","needs-practice","no-opportunity"] as const;
export type JournalOutcome=typeof journalOutcomes[number];
export const journalNextSteps=["repeat","simplify","new-context"] as const;
export type JournalNext=typeof journalNextSteps[number];
export type JournalWeek={week:string;goal:string;track:string;done:JournalTask[];outcome:JournalOutcome|null;next:JournalNext|null};
const journalTracks=["communication","time-focus","emotional-intelligence"];
export function localWeekKey(date:Date){
 const d=new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()));
 d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
 return d.toISOString().slice(0,10);
}
export function validWeekKey(key:unknown):key is string{
 if(typeof key!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(key))return false;
 const d=new Date(key+"T00:00:00Z");
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===key&&d.getUTCDay()===1;
}
export function validateJournal(raw:unknown,goals:readonly string[]):JournalWeek[]{
 if(!Array.isArray(raw))return [];
 const byWeek=new Map<string,JournalWeek>();
 for(const v of raw.slice(0,100)){
  if(!v||typeof v!=="object"||!validWeekKey(v.week)||!goals.includes(v.goal)||!journalTracks.includes(v.track)||!Array.isArray(v.done)||byWeek.has(v.week))continue;
  const outcome=journalOutcomes.includes(v.outcome)?v.outcome as JournalOutcome:null;
  // Explicit lack of opportunity takes precedence over contradictory completion.
  const done=journalTasks.filter(t=>v.done.includes(t)&&(t!=="apply"||outcome!=="no-opportunity"));
  const next=journalNextSteps.includes(v.next)?v.next as JournalNext:null;
  byWeek.set(v.week,{week:v.week,goal:v.goal,track:v.track,done,outcome,next:outcome?next:null});
 }
 return [...byWeek.values()].sort((a,b)=>b.week.localeCompare(a.week)).slice(0,JOURNAL_LIMIT);
}
export function startJournalWeek(weeks:JournalWeek[],week:string,goal:string,track:string,goals:readonly string[]){
 if(!validWeekKey(week)||!goals.includes(goal)||!journalTracks.includes(track)||weeks.some(w=>w.week===week))return weeks;
 return validateJournal([{week,goal,track,done:[],outcome:null,next:null},...weeks],goals);
}
export function updateJournalWeek(weeks:JournalWeek[],week:string,patch:Partial<Pick<JournalWeek,"done"|"outcome"|"next">>,goals:readonly string[]){
 return validateJournal(weeks.map(w=>w.week===week?{...w,...patch}:w),goals);
}
export const journalActions:Record<string,string>={
 communication:"در یک گفت‌وگوی واقعی، منظور طرف مقابل را بازگو کن و یک سؤال روشن‌کننده بپرس.",
 "time-focus":"یک کار مهم را انتخاب کن، زمان تمرکز مشخص کن و نتیجه را با هدف اولیه مقایسه کن.",
 "emotional-intelligence":"در یک موقعیت پرفشار، قبل از پاسخ مکث کن و برداشت خود را از واقعیت جدا کن."
};

// A failed disk deletion must never be reported as a successful deletion.
export function clearGuestStorage(storage:Pick<Storage,"removeItem">):{state:GuestProgress;remember:false;removed:boolean}{
 let removed=false;
 try{storage.removeItem(GUEST_PROGRESS_KEY);removed=true;}catch{/* The caller must explain the failure. */}
 return {state:emptyGuestProgress(),remember:false,removed};
}

// Fixed, authored recommendations: not a prediction of competence.
export function journalPracticeId(track:string):string|null {
 switch(track){
  case "communication":return "lab-boundary-v1";
  case "time-focus":return "lab-priority-v1";
  case "emotional-intelligence":return "lab-feedback-v1";
  default:return null;
 }
}

export function nextJournalAction(week:JournalWeek):JournalTask|"review"|"finished"{
 const pending=journalTasks.find(t=>!week.done.includes(t)&&!(t==="apply"&&week.outcome==="no-opportunity"));
 return pending??(week.outcome&&week.next?"finished":"review");
}
// Previous recorded decision for the same track; never use future weeks.
export function previousJournalDecision(weeks:readonly JournalWeek[],current:string,track:string):JournalWeek|null{
 if(!validWeekKey(current))return null;
 return weeks.filter(w=>validWeekKey(w.week)&&w.week<current&&w.track===track&&w.outcome&&w.next).sort((a,b)=>b.week.localeCompare(a.week))[0]??null;
}
