export type AssessmentPoint={createdAt:Date|string;commScore:number;timeScore:number;eqScore:number};
type Lesson={id:number;skillSlug:string};
type Progress={lessonId:number;status:string};
type Reflection={skillSlug:string};
export function buildSkillProfile(input:{assessments:AssessmentPoint[];lessons:Lesson[];progress:Progress[];reflections:Reflection[]}){
 const ordered=[...input.assessments].sort((a,b)=>new Date(a.createdAt).getTime()-new Date(b.createdAt).getTime());
 const first=ordered[0],last=ordered.at(-1);
 const tracks=[{slug:"communication",title:"ارتباط مؤثر",key:"commScore"},{slug:"time-focus",title:"مدیریت زمان و تمرکز",key:"timeScore"},{slug:"emotional-intelligence",title:"هوش هیجانی پایه",key:"eqScore"}] as const;
 const completed=new Set(input.progress.filter(p=>p.status==="completed").map(p=>p.lessonId));
 return tracks.map(t=>{
  const lessons=input.lessons.filter(l=>l.skillSlug===t.slug);
  return {slug:t.slug,title:t.title,baseline:first?.[t.key]??null,latest:last?.[t.key]??null,
   change:ordered.length>=2?last![t.key]-first![t.key]:null,assessmentCount:ordered.length,
   completed:lessons.filter(l=>completed.has(l.id)).length,total:lessons.length,
   reflections:input.reflections.filter(r=>r.skillSlug===t.slug).length};
 });
}
export function countRecentDays(days:number[],today:number,window:number){
 const unique=new Set(days.filter(d=>d<=today&&d>today-window));
 return unique.size;
}
