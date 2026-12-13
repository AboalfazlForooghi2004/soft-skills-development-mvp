"use client";
import {useState} from "react";
import {ArrowLeft,ArrowRight,Check,ClipboardCheck,RotateCcw} from "lucide-react";
import {dnaOptions,evaluateSkillDna,skillDnaQuestions,skillDnaTracks,type DnaAnswers,type DnaResult,type DnaTrack} from "@/lib/domain/skill-dna";
import {toPersianDigits as fa} from "@/lib/rooyesh-data";
const names:Record<DnaTrack,string>={"communication":"ارتباط مؤثر","time-focus":"مدیریت زمان و تمرکز","emotional-intelligence":"هوش هیجانی"};
export function SkillDna({result,onComplete,onReset,onPlan}:{result:DnaResult|null;onComplete:(r:DnaResult)=>void;onReset:()=>void;onPlan:()=>void}){
 const [answers,setAnswers]=useState<DnaAnswers>({});
 const [step,setStep]=useState(0);
 const [started,setStarted]=useState(false);
 const track=skillDnaTracks[step];
 const questions=skillDnaQuestions.filter(q=>q.track===track);
 const count=skillDnaQuestions.filter(q=>answers[q.id]!==undefined).length;
 const groupDone=questions.every(q=>answers[q.id]!==undefined);
 function next(){
  if(!groupDone)return;
  if(step<skillDnaTracks.length-1){setStep(step+1);return;}
  const evaluated=evaluateSkillDna(answers);if(evaluated)onComplete(evaluated);
 }
 function reset(){setAnswers({});setStep(0);setStarted(true);onReset();}
 return <section className="ry-dna">
 <div className="ry-page-heading"><div><p className="ry-eyebrow">Skill DNA · شناخت اولیه</p><h1>نقشه مهارت‌های من</h1><p>رفتارهای اخیرت را مرور کن و نقطه شروع یادگیری را پیدا کن.</p></div></div>
 <div className="ry-card ry-dna-note"><ClipboardCheck size={23}/><div><h3>خودارزیابی آموزشی، نه آزمون شخصیت</h3><p>این پرسش‌ها ابزار پژوهشی اعتبارسنجی‌شده نیستند و نتیجه آن‌ها تشخیص، نمره شایستگی یا معیار استخدام نیست. پاسخ‌ها و نتیجه فقط تا زمانی که صفحه باز است نگهداری می‌شوند؛ حتی با ذخیره محلی پیشرفت، این ارزیابی ذخیره نمی‌شود.</p></div></div>
 {result?<><div className="ry-card ry-dna-result"><h2>خلاصه خودارزیابی</h2><p>اعداد، شاخص تقریبی فراوانی رفتارهای گزارش‌شده هستند، نه درصد تسلط. هر حوزه دست‌کم به دو پاسخ دارای تجربه نیاز دارد.</p><div className="ry-dna-results">{result.tracks.map(t=><article key={t.track}><h3>{names[t.track]}</h3><small>{fa(t.answered)} از ۳ رفتار دارای پاسخ قابل استفاده</small>{t.score===null?<p className="ry-dna-unknown">شواهد کافی نیست</p>:<><strong>{fa(t.score)} <small>از ۱۰۰</small></strong><progress className="ry-progress" value={t.score} max={100} aria-label={"فراوانی خودگزارش‌شده "+names[t.track]}/></>}</article>)}</div><div className="ry-dna-note"><div><h3>{result.readyForPlan?"پیشنهاد نقطه شروع":"پیشنهاد عمومی رشد"}</h3><p>{result.readyForPlan?(result.priority.length===3?"در هر سه حوزه فراوانی مشابهی گزارش کردی؛ هدف انتخابی تو ترتیب مسیر را مشخص می‌کند.":"برای تمرین بیشتر، این حوزه‌ها در اولویت پیشنهادی قرار می‌گیرند: "+result.priority.map(t=>names[t]).join("، ")+". هدف انتخابی تو همچنان اولویت دارد."):"در دست‌کم یک حوزه اطلاعات کافی نداریم. تا تکمیل شواهد، مسیر رشد از هدف انتخابی استفاده می‌کند و امتیاز ناموجود را صفر فرض نمی‌کند."}</p></div></div><div className="ry-dna-actions"><button className="ry-primary" onClick={onPlan}>مشاهده مسیر رشد <ArrowLeft size={17}/></button><button className="ry-text-button" onClick={reset}><RotateCcw size={16}/> ارزیابی دوباره</button></div></div></>:!started?<div className="ry-card ry-dna-intro"><span className="ry-stat-icon mint"><ClipboardCheck size={26}/></span><h2>از رفتارهای واقعی شروع کنیم</h2><p>به دو هفته گذشته فکر کن. برای هر سؤال، با توجه به موقعیت‌هایی که واقعاً تجربه کردی پاسخ بده. اگر موقعیتی نداشتی، همان گزینه را انتخاب کن؛ لازم نیست حدس بزنی.</p><p>۹ پرسش · ۳ حوزه · بدون ثبت اطلاعات هویتی</p><button className="ry-primary" onClick={()=>setStarted(true)}>شروع خودارزیابی <ArrowLeft size={17}/></button></div>:<div className="ry-card ry-dna-form"><div className="ry-dna-form-head"><span className="ry-muted-pill">مرحله {fa(step+1)} از ۳</span><span>{fa(count)} از ۹ پاسخ</span></div><progress className="ry-progress" value={count} max={skillDnaQuestions.length} aria-label="پیشرفت خودارزیابی"/><h2>{names[track]}</h2><p>در دو هفته گذشته، چند وقت یک‌بار این رفتار را انجام دادی؟</p>{questions.map((q,i)=><fieldset key={q.id}><legend>{fa(step*3+i+1)}. {q.text}</legend><div className="ry-dna-options">{dnaOptions.map(o=><label key={o.id} className={"ry-option "+(answers[q.id]===o.id?"selected":"")}><input type="radio" name={"dna-"+q.id} checked={answers[q.id]===o.id} onChange={()=>setAnswers(prev=>({...prev,[q.id]:o.id}))}/><span>{o.label}</span></label>)}</div></fieldset>)}<div className="ry-dna-actions"><button className="ry-primary" disabled={!groupDone} onClick={next}>{step===2?<><Check size={17}/> مشاهده نتیجه</>:<>مرحله بعد <ArrowLeft size={17}/></>}</button>{step>0&&<button className="ry-text-button" onClick={()=>setStep(step-1)}><ArrowRight size={17}/> مرحله قبل</button>}</div></div>}
 </section>;
}
