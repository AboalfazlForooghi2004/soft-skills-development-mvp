"use client";
import {useState} from "react";
import {ArrowLeft,CheckCircle2,MessageSquare,RotateCcw} from "lucide-react";
import {replaySimulation,criteria,type Decision,type Simulation} from "@/lib/domain/simulation";
import {CoachPanel} from "@/components/CoachPanel";
import {toPersianDigits as fa} from "@/lib/rooyesh-data";

export function SimulationLab({ready,completed,onComplete,catalog,initialScenarioId}:{ready:boolean;completed:string[];onComplete:(id:string)=>void;catalog:Simulation[];initialScenarioId?:string}){
 const [id,setId]=useState(catalog.find(s=>s.id===initialScenarioId)?.id??catalog[0].id);
 const [decisions,setDecisions]=useState<Decision[]>([]);
 const [choice,setChoice]=useState("");
 const [rehearsal,setRehearsal]=useState("");
 const [selfChecks,setSelfChecks]=useState<string[]>([]);
 const sim=catalog.find(s=>s.id===id)!;
 const state=replaySimulation(sim,decisions)!;
 const labels=sim.criterionLabels??criteria;
 function reset(nextId=id){setId(nextId);setDecisions([]);setChoice("");setRehearsal("");setSelfChecks([]);}
 function submit(){
  if(!ready||state.complete||!choice)return;
  const next=[...decisions,{turn:decisions.length,optionId:choice}];
  const validated=replaySimulation(sim,next);if(!validated)return;
  setDecisions(next);setChoice("");setRehearsal("");setSelfChecks([]);
  if(validated.complete)onComplete(id);
 }
 return <section className="ry-simulation">
  <div className="ry-card ry-dna-note"><MessageSquare size={22}/><div><h3>شبیه‌ساز مکالمه چندمرحله‌ای</h3><p>طرف مقابل بر اساس انتخاب تو واکنش متفاوتی نشان می‌دهد. سناریوها و بازخوردها از پیش نوشته شده‌اند؛ این بخش هنوز گفت‌وگوی زنده با AI نیست.</p></div></div>
  <div className="ry-chips">{catalog.map(s=><button key={s.id} aria-pressed={s.id===id} className={s.id===id?"active":""} onClick={()=>{if(s.id!==id)reset(s.id)}}>{s.title}{completed.includes(s.id)?" ✓":""}</button>)}</div>
  <div className="ry-practice-grid"><article className="ry-card ry-scenario">
   <div className="ry-dna-form-head"><span className="ry-muted-pill">{sim.level} · نسخه {fa(sim.version)}</span><span>{fa(decisions.length)} از {fa(sim.turns.length)} تصمیم</span></div>
   <progress className="ry-progress" value={decisions.length} max={sim.turns.length} aria-label="پیشرفت مکالمه"/>
   <h2>{sim.title}</h2><div className="ry-context">{sim.context}</div>
   {state.history.map(h=><div className="ry-dialogue" key={h.turn}><div className="ry-dialogue-peer"><small>{sim.role}</small><p>{h.prompt}</p></div><div className="ry-dialogue-user"><small>پاسخ انتخابی تو</small><p>{h.option.text}</p></div><div className="ry-dialogue-peer"><small>واکنش {sim.role}</small><p>{h.option.reaction}</p></div><div className="ry-feedback"><small>بازخورد آموزشی مرحله {fa(h.turn+1)}</small><p>{h.option.feedback}</p></div></div>)}
   {state.next?<><div className="ry-dialogue-peer"><small>{sim.role} · مرحله {fa(decisions.length+1)}</small><p>{state.next.prompt}</p></div><label className="ry-rehearsal">اول پاسخ خودت را تمرین کن (اختیاری)<textarea maxLength={500} value={rehearsal} onChange={e=>setRehearsal(e.target.value)} placeholder="بدون نام یا اطلاعات شخصی؛ پاسخ پیشنهادی خودت را بنویس"/><small>{fa(rehearsal.length)} / ۵۰۰ · در حافظه همین صفحه؛ فقط با رضایت صریح برای مربی ارسال می‌شود.</small></label><CoachPanel key={sim.id+":"+decisions.length} scenarioId={sim.id} turn={decisions.length} answer={rehearsal} labels={labels}/><fieldset><legend>حالا نزدیک‌ترین پاسخ آماده را برای ادامه انتخاب کن.</legend>{state.next.options.map(o=><label key={o.id} className={"ry-option "+(choice===o.id?"selected":"")}><input type="radio" name="simulation-option" checked={choice===o.id} onChange={()=>setChoice(o.id)}/><span>{o.text}</span></label>)}</fieldset><button className="ry-primary" disabled={!ready||!choice} onClick={submit}>ادامه مکالمه <ArrowLeft size={17}/></button></>:<div className="ry-feedback" role="status"><h3><CheckCircle2 size={20}/> مکالمه کامل شد</h3><p>این گزارش فقط به انتخاب‌های همین سناریو اشاره دارد. تسلط یا شخصیت تو را اندازه‌گیری نمی‌کند.</p>{state.evidence.map(e=><div key={e.id}><strong>{labels[e.id]}</strong><p>{e.turns.length?"در انتخاب‌های مرحله "+e.turns.map(fa).join("، ")+" مشاهده شد.":"در انتخاب‌ها شواهد مشخصی ثبت نشد؛ در تلاش بعدی روی این معیار تمرین کن."}</p></div>)}<button className="ry-text-button" onClick={()=>reset()}><RotateCcw size={16}/> تلاش دوباره</button></div>}
  </article><aside className="ry-card ry-practice-aside"><h3>چک‌لیست بازبینی پاسخ آزاد</h3><p>قبل از انتخاب پاسخ آماده، نوشته خودت را مرور کن. این تیک‌ها خودارزیابی‌اند و در نتیجه محاسبه نمی‌شوند.</p>{Object.entries(labels).map(([key,label])=><label className="ry-check" key={key}><input type="checkbox" checked={selfChecks.includes(key)} disabled={state.complete} onChange={e=>setSelfChecks(old=>e.target.checked?[...old,key]:old.filter(x=>x!==key))}/>{label}</label>)}<hr/><p>تکمیل سناریو تنها پس از هر سه تصمیم ثبت می‌شود. نوشته آزاد با هر مرحله یا خروج از تمرین پاک می‌شود.</p><button className="ry-text-button" onClick={()=>reset()}><RotateCcw size={16}/> شروع از ابتدا</button></aside></div>
 </section>;
}
