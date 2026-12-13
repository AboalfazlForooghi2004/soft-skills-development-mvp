// Local descriptive analytics only. No event tracking, inference of proficiency or network calls.
import type {GuestProgress,GuestCatalog,JournalWeek} from "./guest-progress";
import type {DnaResult,DnaTrack} from "./skill-dna";
export type AnalyticsPeriod=4|8|12;
export const analyticsTracks=["communication","time-focus","emotional-intelligence"] as const;
export type WeekActivity={week:string;recorded:boolean;done:number|null;reviewed:boolean|null;applied:boolean|null};
export function summarizeCatalog(state:GuestProgress,catalog:GuestCatalog){
 const completed=new Set(state.completed),practiced=new Set(state.practiced);
 const tracks=analyticsTracks.map(track=>{
  const keys=[...new Set(catalog.lessons.filter(l=>l.skillSlug===track).map(l=>l.skillSlug+":"+l.orderIndex))];
  return {track,completed:keys.filter(k=>completed.has(k)).length,total:keys.length};
 });
 const ids=[...new Set(catalog.scenarios)];
 return {lessonsCompleted:tracks.reduce((n,t)=>n+t.completed,0),lessonsTotal:tracks.reduce((n,t)=>n+t.total,0),scenariosCompleted:ids.filter(id=>practiced.has(id)).length,scenariosTotal:ids.length,tracks};
}
export function summarizeWeeks(weeks:readonly JournalWeek[],currentMonday:string,period:AnalyticsPeriod){
 const date=new Date(currentMonday+"T00:00:00Z");
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==currentMonday||date.getUTCDay()!==1||![4,8,12].includes(period))return null;
 const byWeek=new Map(weeks.map(w=>[w.week,w]));
 const rows:WeekActivity[]=Array.from({length:period},(_,i)=>{
  const d=new Date(date);d.setUTCDate(d.getUTCDate()-7*i);
  const week=d.toISOString().slice(0,10),w=byWeek.get(week);
  const done=w?["learn","practice","apply"].filter(t=>(w.done as string[]).includes(t)).length:null;
  return {week,recorded:!!w,done,reviewed:w?w.outcome!==null:null,applied:w?w.done.includes("apply"):null};
 }).reverse();
 const recorded=rows.filter(w=>w.recorded);
 return {period,rows,recordedWeeks:recorded.length,activeWeeks:recorded.filter(w=>(w.done??0)>0).length,completedActions:recorded.reduce((n,w)=>n+(w.done??0),0),reviewedWeeks:recorded.filter(w=>w.reviewed===true).length,appliedWeeks:recorded.filter(w=>w.applied===true).length,unrecordedWeeks:period-recorded.length};
}
export type DnaComparison={track:DnaTrack;before:number|null;after:number|null;delta:number|null;reason:"missing_assessment"|"version_mismatch"|"incomplete_items"|null};
export function compareDna(baseline:DnaResult|null,current:DnaResult|null):DnaComparison[]{
 return analyticsTracks.map(track=>{
  const a=baseline?.tracks.find(t=>t.track===track),b=current?.tracks.find(t=>t.track===track);
  // Only fully answered identical three-question domains are comparable in v1.
  // A pair of two-answer averages may be based on different questions.
  const reason=!baseline||!current?"missing_assessment":baseline.version!==current.version||baseline.version!==1?"version_mismatch":a?.answered!==3||b?.answered!==3||a.score===null||b.score===null||!Number.isFinite(a.score)||!Number.isFinite(b.score)?"incomplete_items":null;
  return {track,before:a?.score??null,after:b?.score??null,delta:reason===null?b!.score!-a!.score!:null,reason};
 });
}
