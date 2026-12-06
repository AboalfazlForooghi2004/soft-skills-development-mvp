export type Track = "communication" | "time-focus" | "emotional-intelligence";
export const growthGoals = [
  {id:"balanced",title:"رشد متعادل",tracks:[]},
  {id:"meetings",title:"بیان نظر در جلسات",tracks:["communication","emotional-intelligence"]},
  {id:"focus",title:"مدیریت زمان و تمرکز",tracks:["time-focus","emotional-intelligence"]},
  {id:"conflict",title:"مدیریت گفت‌وگوهای دشوار",tracks:["communication","emotional-intelligence"]},
  {id:"stress",title:"مدیریت فشار کاری",tracks:["emotional-intelligence","time-focus"]},
  {id:"career",title:"آمادگی برای محیط حرفه‌ای",tracks:["communication","time-focus","emotional-intelligence"]},
] as const;
export type GoalId = typeof growthGoals[number]["id"];
export function isGoalId(value: unknown): value is GoalId { return growthGoals.some(g=>g.id===value); }
type Input = {goalId: string; assessmentCompleted: boolean; commScore:number;timeScore:number;eqScore:number;lessons:{id:number;skillSlug:string;orderIndex:number;durationMinutes:number}[];progress:{lessonId:number;status:string}[]};
export function buildLearningPlan(input:Input){
  const goal = growthGoals.find(g=>g.id===input.goalId) ?? growthGoals[0];
  const scores:Record<Track,number> = {communication:input.commScore,"time-focus":input.timeScore,"emotional-intelligence":input.eqScore};
  const ranked = (Object.keys(scores) as Track[]).sort((a,b)=> input.assessmentCompleted ? scores[a]-scores[b] : 0);
  const preferred = goal.tracks as readonly Track[];
  const tracks = [...new Set<Track>([...preferred,...ranked])];
  return tracks.filter(track=>input.lessons.some(l=>l.skillSlug===track)).map(track=>{
    const lessons = input.lessons.filter(l=>l.skillSlug===track).sort((a,b)=>a.orderIndex-b.orderIndex);
    const statuses = new Map(input.progress.map(p=>[p.lessonId,p.status]));
    const completed = lessons.filter(l=>statuses.get(l.id)==="completed").length;
    const next = lessons.find(l=>statuses.get(l.id)==="in_progress");
    return {track,completed,total:lessons.length,nextLessonId:next?.id ?? null,nextMinutes:next?.durationMinutes ?? null,
      reason:preferred.includes(track)?"مرتبط با هدف انتخابی شما":input.assessmentCompleted?"اولویت بر اساس خودارزیابی اولیه یا اخیر":"مسیر عمومی رشد"};
  });
}
