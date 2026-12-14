"use client";
import {useState} from "react";
import {ArrowLeft,CheckCircle2,MessageSquare,RotateCcw} from "lucide-react";
import {criteria,type Simulation} from "@/lib/domain/simulation";
import {rehearsalStage,validRehearsalAnswer,canFinishRehearsalStage} from "@/lib/domain/free-rehearsal";
import {CoachPanel} from "@/components/CoachPanel";
import {toPersianDigits as fa} from "@/lib/rooyesh-data";

export function FreeRehearsal({sim,ready,onComplete}:{sim:Simulation;ready:boolean;onComplete:(id:string)=>void}){
 const [turn,setTurn]=useState(0);
 const [draft,setDraft]=useState("");
 const [original,setOriginal]=useState<string|null>(null);
 const [revision,setRevision]=useState("");
 const [keep,setKeep]=useState(false);
 const [checks,setChecks]=useState<number[]>([]);
 const stage=rehearsalStage(sim,turn);
 const finished=turn===sim.turns.length;
 function clear(){setDraft("");setOriginal(null);setRevision("");setKeep(false);setChecks([]);}
 function restart(){clear();setTurn(0);}
 function next(){if(!ready||!stage||!canFinishRehearsalStage(original,revision,keep))return;clear();setTurn(turn+1);if(turn+1===sim.turns.length)onComplete(sim.id);}
 return <article className="ry-card ry-free-rehearsal">
 <div className="ry-dna-form-head"><span className="ry-muted-pill">پاسخ آزاد · بدون گزینه</span><span>{fa(turn)} از {fa(sim.turns.length)} تمرین</span></div>
 <progress className="ry-progress" value={turn} max={sim.turns.length} aria-label="پیشرفت تمرین آزاد"/>
 <div className="ry-conversation-title"><div><small>تمرین مستقل پاسخ</small><h2>{sim.title}</h2></div><span className="ry-role-avatar" aria-hidden="true"><MessageSquare size={23}/></span></div>
 <p className="ry-context">{sim.context}</p>
 {finished?<div className="ry-feedback" role="status"><h3><CheckCircle2 size={20}/> تمرین پاسخ آزاد کامل شد</h3><p>سه موقعیت را مرور کردی. تکمیل تمرین به معنی تسلط یا ارزیابی خودکار پاسخ نیست. در پیشرفت فقط شناسه سناریو ثبت می‌شود، نه نوشته‌ها یا تیک‌ها.</p><button className="ry-text-button" onClick={restart}><RotateCcw size={16}/> تمرین دوباره</button></div>:stage?<><div className="ry-dialogue-peer"><small>{sim.role} · تمرین {fa(turn+1)}</small>{stage.setup&&<p>{stage.setup}</p>}<p>{stage.prompt}</p></div>
 {original===null?<><label className="ry-rehearsal">پاسخ خودت را بنویس<textarea value={draft} maxLength={500} onChange={e=>setDraft(e.target.value)} placeholder="با زبان خودت، بدون اطلاعات شخصی یا محرمانه"/><small>{fa(draft.length)} / ۵۰۰ · حداقل ۱۰ نویسه؛ فقط در حافظه این صفحه</small></label><button className="ry-primary" disabled={!validRehearsalAnswer(draft)} onClick={()=>{setOriginal(draft.trim());setRevision(draft.trim());}}>مرور پاسخ من <ArrowLeft size={17}/></button></>:<>
 <div className="ry-dialogue-user"><small>پاسخ اولیه تو</small><p>{original}</p></div>
 <section className="ry-free-review"><h3>{stage.focus}</h3><p>این راهنمای ثابت آموزشی است؛ سامانه متن تو را خودکار ارزیابی نکرده است.</p><fieldset><legend>خودت بررسی کن (اختیاری)</legend>{stage.checks.map((q,i)=><label className="ry-check" key={q}><input type="checkbox" checked={checks.includes(i)} onChange={e=>setChecks(old=>e.target.checked?[...old,i]:old.filter(x=>x!==i))}/>{q}</label>)}</fieldset><details><summary>دیدن یک نمونه پاسخ و دلیل آن</summary><p>{stage.example}</p><small>{stage.explanation}</small></details></section>
 <CoachPanel key={sim.id+":"+turn} scenarioId={sim.id} turn={turn} answer={original} labels={sim.criterionLabels??criteria}/>
 <label className="ry-rehearsal">پاسخ نهایی تو<textarea maxLength={500} value={revision} disabled={keep} onChange={e=>setRevision(e.target.value)} placeholder="اگر لازم بود، پاسخ خودت را اصلاح کن"/><small>{fa(revision.length)} / ۵۰۰</small></label>
 <label className="ry-check"><input type="checkbox" checked={keep} onChange={e=>setKeep(e.target.checked)}/> پس از مرور، پاسخ اولیه را حفظ می‌کنم.</label>
 <button className="ry-primary" disabled={!ready||!canFinishRehearsalStage(original,revision,keep)} onClick={next}>{turn+1===sim.turns.length?"پایان تمرین آزاد":"تمرین بعدی"} <ArrowLeft size={17}/></button>
 </>}</>:<p role="status">راهنمای این تمرین آماده نیست.</p>}
 <small>مرحله‌ها مستقل و از پیش نوشته شده‌اند؛ این مکالمه زنده یا واکنش تولیدشده بر اساس متن نیست. نوشته‌ها با ادامه، تغییر حالت یا خروج پاک می‌شوند. فقط مربی محلی در صورت رضایت جداگانه می‌تواند پاسخ اولیه را ارسال کند.</small>
 </article>;
}
