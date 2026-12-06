"use client";
import {useState} from "react";
import {buildLearningPlan,growthGoals,type Track} from "@/lib/domain/learning-plan";
import type {PlatformFullState} from "@/components/RooyeshPlatformClient";
export function GrowthPlan({state,onUpdated,onOpen}:{state:PlatformFullState;onUpdated:(state:PlatformFullState)=>void;onOpen:(track:Track,id:number)=>void}){
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const {user,lessons,progress,skills}=state;
  const plan=buildLearningPlan({...user,goalId:user.growthGoalId,lessons,progress});
  async function changeGoal(goalId:string){
    setBusy(true);setError("");
    try{
      const res=await fetch("/api/auth/otp",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"update_profile",growthGoalId:goalId})});
      const data=await res.json();
      if(!res.ok||!data.user)throw Error(data.error||"ذخیره هدف ناموفق بود");
      onUpdated(data);
    }catch(e){setError(e instanceof Error?e.message:"خطا در ارتباط");}finally{setBusy(false);}
  }
  return <section className="space-y-5"><header><h1 className="text-2xl font-bold text-[#146C54]">مسیر رشد من</h1><p className="mt-2 text-sm">مسیر پیشنهادی بر پایه هدف انتخابی، خودارزیابی و پیشرفت ثبت‌شده است؛ تشخیص تخصصی نیست.</p></header>
    <div className="rounded-2xl border bg-white p-5 space-y-3"><p className="text-sm">هدف شخصی: {user.mainGoal||"هنوز تعیین نشده"}</p><label className="block text-sm">تمرکز مسیر<select className="mt-2 w-full rounded-xl border p-3" value={user.growthGoalId} disabled={busy} onChange={e=>void changeGoal(e.target.value)}>{growthGoals.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>{error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}</div>
    {!user.assessmentCompleted&&<p className="rounded-xl bg-amber-50 p-4 text-sm">برای فعال شدن تمرین‌ها، ابتدا آزمون سطح‌سنجی را کامل کنید.</p>}
    {plan.map((step,i)=>{const skill=skills.find(s=>s.slug===step.track);const lesson=lessons.find(l=>l.id===step.nextLessonId);return <article key={step.track} className="rounded-2xl border bg-white p-5 space-y-3"><p className="text-xs text-[#52605B]">مرحله {i+1} · {step.reason}</p><h2 className="font-bold">{skill?.title||step.track}</h2><p className="text-sm">{step.completed} از {step.total} درس</p><progress className="w-full accent-[#146C54]" value={step.completed} max={step.total} aria-label={skill?.title||step.track}/>{lesson?<><p className="text-sm">{lesson.title} · {step.nextMinutes} دقیقه</p><button disabled={!user.assessmentCompleted} onClick={()=>onOpen(step.track,lesson.id)} className="rounded-xl bg-[#146C54] px-4 py-2 text-white disabled:opacity-40">ادامه مسیر</button></>:<p className="text-sm">{step.completed===step.total?"مسیر تکمیل شده":"درس باز در دسترس نیست"}</p>}</article>})}
  </section>;
}
