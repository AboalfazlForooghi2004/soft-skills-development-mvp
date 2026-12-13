// Educational self-report v1; not a validated psychometric instrument.
export const SKILL_DNA_VERSION=1;
export const skillDnaTracks=["communication","time-focus","emotional-intelligence"] as const;
export type DnaTrack=typeof skillDnaTracks[number];
type Question={id:string;track:DnaTrack;text:string};
export const skillDnaQuestions:readonly Question[]=[
 {id:"c1",track:"communication",text:"پیش از پاسخ دادن، حرف طرف مقابل را با یک جمله خلاصه کردم تا مطمئن شوم درست فهمیده‌ام."},
 {id:"c2",track:"communication",text:"وقتی درخواستی با اولویت‌هایم تعارض داشت، محدودیت خود را محترمانه و روشن بیان کردم."},
 {id:"c3",track:"communication",text:"در گفت‌وگوی کاری یا گروهی، نظر یا درخواست خود را با مثال مشخص بیان کردم."},
 {id:"t1",track:"time-focus",text:"پیش از شروع کار، مهم‌ترین اولویت خود را مشخص کردم."},
 {id:"t2",track:"time-focus",text:"برای یک کار مهم، زمان مشخصی بدون حواس‌پرتی در نظر گرفتم."},
 {id:"t3",track:"time-focus",text:"وقتی چند کار هم‌زمان داشتم، بر اساس اهمیت و موعد تحویل درباره ترتیب آن‌ها تصمیم گرفتم."},
 {id:"e1",track:"emotional-intelligence",text:"در موقعیت پرفشار، قبل از واکنش دادن احساس خود را تشخیص دادم و مکث کردم."},
 {id:"e2",track:"emotional-intelligence",text:"هنگام اختلاف‌نظر، پیش از نتیجه‌گیری تلاش کردم دیدگاه طرف مقابل را درک کنم."},
 {id:"e3",track:"emotional-intelligence",text:"هنگام دریافت بازخورد، برای فهمیدن منظور طرف مقابل سؤال روشن‌کننده پرسیدم."}
];
export const dnaOptions=[
 {id:"rarely",label:"به‌ندرت یا هیچ‌وقت",value:0},
 {id:"sometimes",label:"گاهی",value:1},
 {id:"often",label:"اغلب",value:2},
 {id:"usually",label:"تقریباً هر بار",value:3},
 {id:"no-opportunity",label:"موقعیتش را نداشتم / یادم نیست",value:null}
] as const;
export type DnaOption=typeof dnaOptions[number]["id"];
export type DnaAnswers=Partial<Record<string,DnaOption>>;
export type DnaResult={version:1;tracks:{track:DnaTrack;answered:number;score:number|null}[];readyForPlan:boolean;priority:DnaTrack[]};
export function evaluateSkillDna(input:unknown):DnaResult|null{
 if(!input||typeof input!=="object"||Array.isArray(input))return null;
 const answers=input as Record<string,unknown>;
 if(Object.keys(answers).length!==skillDnaQuestions.length||skillDnaQuestions.some(q=>!Object.hasOwn(answers,q.id)||!dnaOptions.some(o=>o.id===answers[q.id])))return null;
 const tracks=skillDnaTracks.map(track=>{
  const values=skillDnaQuestions.filter(q=>q.track===track).map(q=>dnaOptions.find(o=>o.id===answers[q.id])!.value).filter((v):v is 0|1|2|3=>v!==null);
  return {track,answered:values.length,score:values.length>=2?Math.round(values.reduce<number>((sum,v)=>sum+v,0)/(values.length*3)*100):null};
 });
 const readyForPlan=tracks.every(t=>t.score!==null);
 const min=readyForPlan?Math.min(...tracks.map(t=>t.score!)):null;
 return {version:SKILL_DNA_VERSION,tracks,readyForPlan,priority:min===null?[]:tracks.filter(t=>t.score===min).map(t=>t.track)};
}
export function dnaPlannerInput(result:DnaResult|null){
 if(!result?.readyForPlan)return {assessmentCompleted:false,commScore:0,timeScore:0,eqScore:0};
 return {assessmentCompleted:true,commScore:result.tracks.find(t=>t.track==="communication")!.score!,timeScore:result.tracks.find(t=>t.track==="time-focus")!.score!,eqScore:result.tracks.find(t=>t.track==="emotional-intelligence")!.score!};
}
