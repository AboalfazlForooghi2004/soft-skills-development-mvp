"use client";
import {useEffect,useState} from "react";
import {BookOpen,MessageSquare,CalendarDays,ClipboardCheck} from "lucide-react";
import {summarizeCatalog,summarizeWeeks,compareDna,type AnalyticsPeriod} from "@/lib/domain/growth-analytics";
import {localWeekKey,type GuestProgress,type GuestCatalog} from "@/lib/domain/guest-progress";
import type {DnaResult} from "@/lib/domain/skill-dna";
import {toPersianDigits as fa} from "@/lib/rooyesh-data";
const names:Record<string,string>={communication:"ارتباط مؤثر","time-focus":"مدیریت زمان و تمرکز","emotional-intelligence":"هوش هیجانی"};
function weekLabel(key:string){return new Intl.DateTimeFormat("fa-IR",{calendar:"persian",timeZone:"UTC",day:"numeric",month:"short"}).format(new Date(key+"T00:00:00Z"));}
export function GrowthAnalytics({state,catalog,ready,currentDna,baseline,onBaseline,onAssess,onJournal}:{state:GuestProgress;catalog:GuestCatalog;ready:boolean;currentDna:DnaResult|null;baseline:DnaResult|null;onBaseline:(value:DnaResult|null)=>void;onAssess:()=>void;onJournal:()=>void}){
 const [period,setPeriod]=useState<AnalyticsPeriod>(4);
 const [monday,setMonday]=useState("");
 useEffect(()=>{const refresh=()=>setMonday(localWeekKey(new Date()));refresh();window.addEventListener("focus",refresh);const interval=window.setInterval(refresh,60000);return()=>{window.removeEventListener("focus",refresh);window.clearInterval(interval);};},[]);
 const counts=summarizeCatalog(state,catalog);
 const weekly=monday?summarizeWeeks(state.journal??[],monday,period):null;
 const comparison=compareDna(baseline,currentDna);
 const hasRetest=baseline!==null&&currentDna!==null&&baseline!==currentDna;
 if(!ready)return <section className="ry-card" role="status">در حال بازیابی پیشرفت این مرورگر…</section>;
 return <section className="ry-analytics" aria-label="تحلیل رشد">
 <div className="ry-card ry-dna-note"><ClipboardCheck size={24}/><div><h3>فعالیت، نه نمره مهارت</h3><p>تعداد درس‌ها، سناریوها و اقدام‌های ثبت‌شده فقط میزان فعالیت را توصیف می‌کند. این اعداد نه درصد تسلط هستند، نه معیار استخدام یا پیش‌بینی عملکرد.</p></div></div>
 <div className="ry-analytics-metrics">{[{title:"درس‌های تکمیل‌شده",value:counts.lessonsCompleted,total:counts.lessonsTotal,Icon:BookOpen},{title:"سناریوهای یکتای تمرین‌شده",value:counts.scenariosCompleted,total:counts.scenariosTotal,Icon:MessageSquare}].map(m=><article className="ry-card" key={m.title}><span className="ry-stat-icon mint"><m.Icon size={22}/></span><h3>{m.title}</h3><strong>{fa(m.value)} <small>از {fa(m.total)}</small></strong><progress className="ry-progress" value={m.value} max={Math.max(1,m.total)} aria-label={m.title}/></article>)}</div>
 <div className="ry-card ry-analytics-panel"><h2>پیشرفت مسیرهای آموزشی</h2><p>مجموع شناسه‌های تکمیل‌شده، بدون تاریخ تکمیل یا شمارش تکرار تمرین.</p>{counts.tracks.map(t=><div className="ry-analytics-track" key={t.track}><div><strong>{names[t.track]}</strong><span>{fa(t.completed)} از {fa(t.total)} درس</span></div><progress className="ry-progress" value={t.completed} max={Math.max(1,t.total)} aria-label={names[t.track]}/></div>)}</div>
 <div className="ry-card ry-analytics-panel"><div className="ry-dna-form-head"><div><h2>فعالیت‌های هفتگی</h2><p>بر اساس دفترچه رشد و ثبت خود کاربر</p></div><CalendarDays size={23}/></div><div className="ry-chips" aria-label="بازه تحلیل">{([4,8,12] as const).map(n=><button key={n} className={period===n?"active":""} aria-pressed={period===n} onClick={()=>setPeriod(n)}>{fa(n)} هفته</button>)}</div>
 {weekly&&<><div className="ry-analytics-summary">{[{name:"هفته دارای سابقه",n:weekly.recordedWeeks},{name:"هفته دارای اقدام ثبت‌شده",n:weekly.activeWeeks},{name:"اقدام انجام‌شده",n:weekly.completedActions},{name:"هفته مرورشده",n:weekly.reviewedWeeks},{name:"هفته با کاربرد واقعی ثبت‌شده",n:weekly.appliedWeeks}].map(m=><article key={m.name}><strong>{fa(m.n)}</strong><small>{m.name}</small></article>)}</div>
 <p>هفته بدون سابقه را صفر فعالیت فرض نمی‌کنیم. هفته جاری هنوز ممکن است کامل نشده باشد.</p>
 <div className="ry-analytics-weeks">{weekly.rows.map(w=><div className="ry-analytics-week" key={w.week}><span>{weekLabel(w.week)}{w.week===monday?" · جاری":""}</span>{w.recorded?<><progress className="ry-progress" value={w.done??0} max={3} aria-label={"اقدام ثبت‌شده "+weekLabel(w.week)}/><small>{fa(w.done??0)} از ۳</small></>:<><span className="ry-analytics-missing">بدون سابقه</span><small>—</small></>}</div>)}</div>
 {!weekly.recordedWeeks&&<div className="ry-dna-note"><p>هنوز برای این بازه سابقه‌ای ثبت نشده است.</p><button className="ry-text-button" onClick={onJournal}>شروع برنامه هفتگی</button></div>}</>}
 </div>
 <div className="ry-card ry-analytics-panel"><h2>مقایسه خودارزیابی Skill DNA</h2><p>فقط در همین نشست: یک خط پایه اختیاری انتخاب کن و سپس دوباره همان پرسش‌ها را پاسخ بده. برای مقایسه هر حوزه باید هر سه سؤال در هر دو ارزیابی پاسخ قابل استفاده داشته باشند. بازه‌های دو هفته‌ای ممکن است هم‌پوشانی داشته باشند؛ تغییر عدد اثبات رشد واقعی نیست.</p>
 {!baseline?<div className="ry-dna-actions"><button className="ry-primary" disabled={!currentDna} onClick={()=>onBaseline(currentDna)}>ثبت خط پایه این نشست</button><button className="ry-text-button" onClick={onAssess}>{currentDna?"مشاهده خودارزیابی":"انجام خودارزیابی"}</button></div>:<><div className="ry-dna-actions"><button className="ry-primary" onClick={onAssess}>رفتن به ارزیابی دوباره</button><button className="ry-text-button" onClick={()=>onBaseline(null)}>حذف خط پایه</button></div>{!hasRetest?<p role="status">خط پایه ثبت شد؛ برای مقایسه یک ارزیابی جدید انجام بده.</p>:<div className="ry-analytics-comparison">{comparison.map(c=><article key={c.track}><h3>{names[c.track]}</h3>{c.delta===null?<p>داده هم‌سنجه کافی نیست.</p>:<><div className="ry-analytics-track"><div><span>خط پایه</span><strong>{fa(c.before!)}</strong></div><progress className="ry-progress" value={c.before!} max={100} aria-label={"خط پایه "+names[c.track]}/></div><div className="ry-analytics-track"><div><span>ارزیابی جدید</span><strong>{fa(c.after!)}</strong></div><progress className="ry-progress" value={c.after!} max={100} aria-label={"ارزیابی جدید "+names[c.track]}/></div><p>اختلاف شاخص فراوانی خودگزارش‌شده: {c.delta>0?"+":""}{fa(c.delta)} واحد</p></>}</article>)}</div>}</>}
 <small>نتیجه، خط پایه و پاسخ‌های Skill DNA در مرورگر ذخیره نمی‌شوند و با تازه‌سازی یا پاک کردن پیشرفت از بین می‌روند. هیچ داده تحلیلی به سرور یا هوش مصنوعی ارسال نمی‌شود.</small></div>
 </section>;
}
