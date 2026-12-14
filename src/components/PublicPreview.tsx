"use client";

import {useState} from "react";
import {ArrowDownLeft, ArrowLeft, BookOpen, Check, ClipboardCheck, ChevronDown, Clock, Compass, HeartHandshake, Home, Lock, MessageSquare, RotateCcw, Search, Sparkles, Target} from "lucide-react";
import {LESSONS_SEED, SKILLS_SEED, toPersianDigits as fa} from "@/lib/rooyesh-data";
import {scenarios, evaluateChoice} from "@/lib/domain/practice";
import {buildLearningPlan,growthGoals} from "@/lib/domain/learning-plan";
import {skillCategories,normalizeSearch} from "@/lib/domain/catalog";
import type {ProgressItem} from "@/components/LearningPathView";
import {useGuestProgress} from "@/lib/use-guest-progress";
import {lessonKey,journalPracticeId} from "@/lib/domain/guest-progress";
import {SkillDna} from "@/components/SkillDna";
import {dnaPlannerInput,type DnaResult} from "@/lib/domain/skill-dna";
import {AcademyCheck} from "@/components/AcademyCheck";
import {academyUnits} from "@/lib/domain/academy";
import {SimulationLab} from "@/components/SimulationLab";
import {simulations} from "@/lib/domain/simulation";
import {businessSimulations} from "@/lib/domain/business-simulation";
const allSimulations=[...simulations,...businessSimulations];
import {GrowthJournal} from "@/components/GrowthJournal";
import {GrowthAnalytics} from "@/components/GrowthAnalytics";
import "./public-preview.css";
import "./design-v2.css";

const skills=SKILLS_SEED.map((s,i)=>({...s,id:i+1}));
const lessons=LESSONS_SEED.map((l,i)=>({...l,id:i+1}));
const guestCatalog={lessons,scenarios:[...scenarios.map(s=>s.id),...allSimulations.map(s=>s.id)],goals:growthGoals.map(g=>g.id)};
type Tab="home"|"library"|"lessons"|"practice"|"growth"|"dna";
const tabs=[
 {id:"home",label:"داشبورد",Icon:Home},
 {id:"dna",label:"مهارت‌های من",Icon:ClipboardCheck},
 {id:"library",label:"کشف مهارت‌ها",Icon:Compass},
 {id:"lessons",label:"آکادمی",Icon:BookOpen},
 {id:"growth",label:"مسیر رشد من",Icon:Target},
 {id:"practice",label:"تمرینگاه",Icon:MessageSquare},
] as const;
const tracks={
 "communication":{Icon:MessageSquare,tone:"lavender",number:"۰۱",tag:"ارتباط و گفتگو"},
 "time-focus":{Icon:Clock,tone:"peach",number:"۰۲",tag:"تمرکز و بهره‌وری"},
 "emotional-intelligence":{Icon:HeartHandshake,tone:"mint",number:"۰۳",tag:"خودآگاهی و همدلی"},
} as const;

function Brand(){return <div className="ry-brand"><span className="ry-mark" aria-hidden="true"><svg viewBox="0 0 42 42" fill="none"><path d="M21 33V17M21 24C9 24 7 15 8 9C19 9 23 14 21 24ZM21 20C21 9 29 5 35 6C36 17 30 23 21 24" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/><path d="M13 33H29" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/></svg></span><span><strong>رویش<span className="ry-brand-dot">.</span></strong><small>ROOYESH</small></span></div>}
export function PublicPreview(){
 const [tab,setTab]=useState<Tab>("home");
 const [dna,setDna]=useState<DnaResult|null>(null);
 const [dnaBaseline,setDnaBaseline]=useState<DnaResult|null>(null);
 const [growthView,setGrowthView]=useState<"plan"|"analytics">("plan");
 const [track,setTrack]=useState<string>(skills[0].slug);
 const [lessonId,setLessonId]=useState(lessons[0].id);
 const guest=useGuestProgress(guestCatalog);
 const {state:guestState}=guest;
 const completed=lessons.filter(l=>guestState.completed.includes(lessonKey(l))).map(l=>l.id);
 const goal=guestState.goal;
 const [practiceMode,setPracticeMode]=useState<"simulation"|"business"|"quick">("simulation");
 const [labReset,setLabReset]=useState(0);
 const [labStart,setLabStart]=useState<string|undefined>(undefined);
 const [scenarioId,setScenarioId]=useState(scenarios[0].id);
 const [choice,setChoice]=useState("");
 const [submitted,setSubmitted]=useState(false);
 const practiced=guestState.practiced;
 const quickPracticed=practiced.filter(id=>scenarios.some(s=>s.id===id));
 function finishSimulation(id:string){if(guest.ready&&allSimulations.some(s=>s.id===id)&&!practiced.includes(id))guest.save({...guestState,practiced:[...practiced,id]});}
 const [confirmClear,setConfirmClear]=useState(false);
 const [settingsDetails,setSettingsDetails]=useState(false);
 const [journalReset,setJournalReset]=useState(0);
 const [query,setQuery]=useState("");
 const [availableOnly,setAvailableOnly]=useState(true);
 const scenario=scenarios.find(s=>s.id===scenarioId)!;
 const result=submitted?evaluateChoice(scenario,choice):null;
 const progress:ProgressItem[]=lessons.map(l=>({id:l.id,userId:0,lessonId:l.id,skillSlug:l.skillSlug,status:completed.includes(l.id)?"completed":l.orderIndex===1||lessons.some(p=>p.skillSlug===l.skillSlug&&p.orderIndex===l.orderIndex-1&&completed.includes(p.id))?"in_progress":"locked",lastSelfRating:null,completedAt:null}));
 const plan=buildLearningPlan({goalId:goal,...dnaPlannerInput(dna),lessons,progress});
 const next=lessons.find(l=>l.id===plan.find(p=>p.nextLessonId!==null)?.nextLessonId);
 const selected=lessons.find(l=>l.id===lessonId&&l.skillSlug===track)??lessons.find(l=>l.skillSlug===track)!;
 const selectedStatus=progress.find(p=>p.lessonId===selected.id)?.status;
 const [passedChecks,setPassedChecks]=useState<string[]>([]);
 const unitKey=lessonKey(selected);
 const unit=academyUnits[unitKey];
 const canComplete=passedChecks.includes(unitKey);
 const pct=Math.round(completed.length/lessons.length*100);
 const filtered=skillCategories.filter(c=>{
   const linked=skills.filter(s=>(c.tracks as readonly string[]).includes(s.slug));
   return (!availableOnly||linked.length>0)&&normalizeSearch([c.title,c.description,...linked.flatMap(s=>[s.title,s.description])].join(" ")).includes(normalizeSearch(query));
 });
 function navigate(t:Tab){setTab(t);window.scrollTo({top:0,behavior:"instant"});}
 function open(slug:string,id?:number){setTrack(slug);setLessonId(id??lessons.find(l=>l.skillSlug===slug&&progress.find(p=>p.lessonId===l.id)?.status==="in_progress")?.id??lessons.find(l=>l.skillSlug===slug)!.id);navigate("lessons");}
 function openTrackPractice(slug:string){const id=journalPracticeId(slug);if(!id)return;setLabStart(id);setLabReset(n=>n+1);setPracticeMode("simulation");navigate("practice");}
 function chooseScenario(id:string){setScenarioId(id);setChoice("");setSubmitted(false);}
 function markLesson(){if(guest.ready&&canComplete&&selectedStatus==="in_progress"&&!guestState.completed.includes(lessonKey(selected)))guest.save({...guestState,completed:[...guestState.completed,lessonKey(selected)]});}
 function submitPractice(){if(!guest.ready||!choice||submitted)return;setSubmitted(true);if(!practiced.includes(scenarioId))guest.save({...guestState,practiced:[...practiced,scenarioId]});}
 function CourseCard({skill}:{skill:typeof skills[number]}){
   const meta=tracks[skill.slug],Icon=meta.Icon;
   const items=lessons.filter(l=>l.skillSlug===skill.slug);
   const count=items.filter(l=>completed.includes(l.id)).length;
   return <article className="ry-course"><div className={"ry-course-cover "+meta.tone}><span className="ry-course-number" aria-hidden="true">{meta.number}</span><div className="ry-cover-orbit"/><span className="ry-course-icon"><Icon size={34} strokeWidth={1.6}/></span><span className="ry-course-tag">{meta.tag}</span></div><div className="ry-course-body"><h3>{skill.title}</h3><p>{skill.subtitle}</p><div className="ry-course-meta"><span><BookOpen size={15}/> {fa(items.length)} درس</span><span><Clock size={15}/> {fa(items.reduce((sum,l)=>sum+l.durationMinutes,0))} دقیقه</span></div><progress className="ry-progress" value={count} max={items.length} aria-label={"پیشرفت "+skill.title}/><div className="ry-course-bottom"><small>{fa(count)} از {fa(items.length)} درس</small><button className="ry-text-button" onClick={()=>open(skill.slug)}>مشاهده مسیر <ArrowLeft size={17}/></button></div></div></article>
 }
 return <div className="ry-app ry-v2" data-page={tab} data-design="2" dir="rtl">
  <a className="ry-skip-link" href="#main-content">رفتن به محتوای اصلی</a>
  <aside className="ry-sidebar">
    <button className="ry-brand-button" onClick={()=>navigate("home")} aria-label="رویش، داشبورد"><Brand/></button>
    <div className="ry-sidebar-label">فضای رشد شخصی</div>
    <nav aria-label="منوی اصلی" className="ry-nav">{tabs.map(({id,label,Icon})=><button key={id} type="button" aria-current={tab===id?"page":undefined} onClick={()=>navigate(id)} className={tab===id?"active":""}><Icon size={20} strokeWidth={1.8}/><span>{label}</span>{tab===id&&<span className="ry-nav-dot"/>}</button>)}</nav>
    <div className="ry-sidebar-foot"><div className="ry-side-callout"><span className="ry-mini-icon"><Lock size={18}/></span><strong>فضای شخصی تو</strong><p>نسخه مهمان، بدون حساب کاربری</p><button className="ry-text-button" onClick={()=>{setSettingsDetails(true);document.getElementById("guest-settings")?.scrollIntoView({block:"start"});}}>داده‌ها و حریم خصوصی <ArrowLeft size={15}/></button></div><div className="ry-guest"><span className="ry-avatar">ر</span><div><strong>کاربر مهمان</strong><small>نسخه پیش‌نمایش</small></div></div></div>
  </aside>
  <div className="ry-shell">
    <header className="ry-topbar"><div className="ry-mobile-brand"><Brand/></div><div className="ry-breadcrumb"><span>فضای یادگیری</span><span>/</span><strong>{tabs.find(t=>t.id===tab)?.label}</strong></div><div className="ry-top-actions"><button className="ry-search-shortcut" onClick={()=>{setQuery("");navigate("library")}} aria-label="جستجوی مهارت"><Search size={18}/><span>جستجوی مهارت‌ها</span></button><span className="ry-preview-badge"><span/> پیش‌نمایش</span></div></header>
    <main className="ry-main" id="main-content" tabIndex={-1}>
      {tab==="home"&&<>
        <header className="ry-v2-welcome"><div><p className="ry-eyebrow"><span/> فضای رشد تو / ۰۱</p><h1>مهارت ساختنی است<span>.</span></h1><p>با یک موقعیت واقعی شروع کن؛ یاد بگیر، تمرین کن و در زندگی به کار ببر.</p></div><span className="ry-v2-edition">ROOYESH<br/><strong>STUDIO 02</strong></span></header>
        <div className="ry-v2-home-grid">
          <section className="ry-v2-feature">
            <div className="ry-v2-feature-copy"><span className="ry-v2-tag"><Sparkles size={16}/> قدم بعدی تو</span><h2>{practiced.length===0?"یک گفت‌وگوی دشوار را تمرین کن":next?next.title:"آموخته‌هایت را به کار ببر"}</h2><p>{practiced.length===0?"وقتی همکارت یک درخواست فوری دارد اما خودت موعد تحویل مهمی داری، چطور پاسخ می‌دهی؟":next?"درس بعدی را مرور کن و یک اقدام کوچک را امتحان کن.":"موقعیتی دیگر را تمرین کن و پاسخ خودت را مرور کن."}</p><button className="ry-primary" onClick={()=>{if(practiced.length===0)openTrackPractice("communication");else if(next)open(next.skillSlug,next.id);else navigate("practice");}}>{practiced.length===0?"شروع اولین تمرین":next?"ادامه یادگیری":"رفتن به تمرینگاه"} <ArrowDownLeft size={21}/></button><button className="ry-text-button" onClick={()=>{setGrowthView("plan");navigate("growth");}}>اول هدفم را انتخاب می‌کنم</button></div>
            <div className="ry-v2-scene" aria-label="نمونه یک موقعیت تمرینی"><div className="ry-v2-scene-top"><span><MessageSquare size={18}/> موقعیت نمونه</span><span>۰۱ / ۰۳</span></div><div className="ry-v2-chat"><span className="ry-v2-chat-avatar">ه</span><div><small>همکار</small><p>میشه این گزارش رو هم تا پایان امروز انجام بدی؟</p></div></div><div className="ry-v2-chat reply"><div><small>نوبت تو</small><p>چطور بدون قول غیرواقعی پاسخ می‌دهی؟</p></div><span className="ry-v2-chat-avatar"><MessageSquare size={18}/></span></div><div className="ry-v2-scene-foot"><span/> <span/> <span/> <small>تمرین شبیه‌سازی‌شده، بدون AI زنده</small></div></div>
          </section>
          <aside className="ry-v2-week"><span className="ry-v2-tag"><Target size={17}/> برنامه شخصی</span><h2>این هفته، یک قدم.</h2><p>{growthGoals.find(g=>g.id===goal)?.title??"رشد متعادل"}</p><div className="ry-v2-week-items">{[{name:"یادگیری",Icon:BookOpen},{name:"تمرین",Icon:MessageSquare},{name:"کاربرد واقعی",Icon:Check}].map((x,i)=><div key={x.name}><span><x.Icon size={18}/></span><strong>{x.name}</strong><small>۰{fa(i+1)}</small></div>)}</div><button className="ry-v2-outline" onClick={()=>{setGrowthView("plan");navigate("growth");}}>برنامه و دفترچه <ArrowLeft size={19}/></button></aside>
        </div>
        <section className="ry-v2-launch"><div className="ry-section-heading"><div><p className="ry-eyebrow">از مسئله شروع کن</p><h2>کدام موقعیت برای تو آشناست؟</h2></div><button className="ry-text-button" onClick={()=>navigate("library")}>همه مهارت‌ها <ArrowLeft size={18}/></button></div><div className="ry-v2-problems">{([{track:"communication",num:"۰۱",title:"نه گفتن برایم سخت است",desc:"مرزبندی و ارتباط",Icon:MessageSquare,tone:"lavender"},{track:"time-focus",num:"۰۲",title:"کارهایم روی هم جمع شده‌اند",desc:"زمان و اولویت",Icon:Clock,tone:"peach"},{track:"emotional-intelligence",num:"۰۳",title:"بازخورد گرفتن برایم دشوار است",desc:"همدلی و گفت‌وگو",Icon:HeartHandshake,tone:"mint"}] as const).map(item=><button key={item.track} className={"ry-v2-problem "+item.tone} onClick={()=>openTrackPractice(item.track)}><span className="ry-v2-problem-top"><item.Icon size={28}/><small>{item.num}</small></span><strong>{item.title}</strong><span>{item.desc} <ArrowDownLeft size={20}/></span></button>)}</div></section>
        <section className="ry-v2-activity"><div><p className="ry-eyebrow">فعالیت ثبت‌شده، نه تسلط</p><h2>قدم‌های تا امروز</h2><button className="ry-text-button" onClick={()=>{setGrowthView("analytics");navigate("growth");}}>تحلیل رشد <ArrowLeft size={17}/></button></div><div><strong>{fa(completed.length)}<small> / {fa(lessons.length)}</small></strong><span>درس تکمیل‌شده</span></div><div><strong>{fa(practiced.length)}<small> / {fa(scenarios.length+allSimulations.length)}</small></strong><span>سناریوی یکتا</span></div><div><strong>{fa(pct)}٪</strong><span>درس‌های تکمیل‌شده</span><progress className="ry-progress" value={pct} max={100} aria-label="پیشرفت کلی"/></div></section>
        <section className="ry-v2-secondary"><button onClick={()=>navigate("dna")}><ClipboardCheck size={26}/><div><strong>{dna?"نتیجه خودارزیابی":"نقشه مهارت‌های من"}</strong><small>۹ سؤال برای شناخت اولیه</small></div><ArrowLeft size={20}/></button><button onClick={()=>navigate("lessons")}><BookOpen size={26}/><div><strong>آکادمی رویش</strong><small>۱۵ درس کوتاه و تمرین کاربردی</small></div><ArrowLeft size={20}/></button></section>
      </>}
      {tab==="dna"&&<SkillDna result={dna} onComplete={setDna} onReset={()=>setDna(null)} onPlan={()=>{setGrowthView("plan");navigate("growth");}} onPractice={openTrackPractice}/>}
      {tab==="library"&&<>
        <div className="ry-page-heading"><div><p className="ry-eyebrow">کشف و یادگیری</p><h1>چه چیزی را می‌خواهی بهتر انجام بدهی؟</h1><p>از یک مسئله واقعی شروع کن یا در مسیرهای آموزشی آماده جستجو کن.</p></div></div>
        <section className="ry-library-problems" aria-label="انتخاب مسئله">{([{track:"communication",title:"نه گفتن برایم سخت است",desc:"مرزبندی محترمانه",Icon:MessageSquare},{track:"time-focus",title:"کارهایم روی هم جمع شده‌اند",desc:"اولویت‌بندی و ظرفیت",Icon:Clock},{track:"emotional-intelligence",title:"از بازخورد ناراحت می‌شوم",desc:"گفت‌وگوی دشوار",Icon:HeartHandshake}] as const).map(item=><button key={item.track} onClick={()=>openTrackPractice(item.track)}><item.Icon size={23}/><strong>{item.title}</strong><small>{item.desc}</small><span>شروع تمرین <ArrowLeft size={16}/></span></button>)}</section><div className="ry-filter"><label className="ry-search-field"><Search size={19}/><input aria-label="جستجوی مهارت" placeholder="نام مهارت، مثلاً مذاکره..." value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="ry-check"><input type="checkbox" checked={availableOnly} onChange={e=>setAvailableOnly(e.target.checked)}/> فقط مسیرهای آماده</label></div>
        {!filtered.length&&<div className="ry-card ry-empty" role="status">در مسیرهای انتخاب‌شده نتیجه‌ای پیدا نشد. <button className="ry-text-button" onClick={()=>{setQuery("");setAvailableOnly(true);}}>نمایش مسیرهای آماده</button> <button className="ry-text-button" onClick={()=>setAvailableOnly(false)}>جستجو در دسته‌های آینده</button></div>}
        <div className="ry-courses">{skills.filter(s=>filtered.some(c=>(c.tracks as readonly string[]).includes(s.slug))).map(s=><CourseCard key={s.slug} skill={s}/>)}</div>
        {filtered.some(c=>!c.tracks.length)&&<section><div className="ry-section-heading"><div><h2>در مسیر توسعه</h2><p>این دسته‌ها هنوز درس آماده ندارند.</p></div></div><div className="ry-categories">{filtered.filter(c=>!c.tracks.length).map(c=><article className="ry-card" key={c.id}><span className="ry-muted-pill">به‌زودی</span><h3>{c.title}</h3><p>{c.description}</p></article>)}</div></section>}
      </>}
      {tab==="lessons"&&<>
        <div className="ry-page-heading"><div><p className="ry-eyebrow">آکادمی رویش</p><h1>یادگیری گام‌به‌گام</h1><p>درس‌های کوتاه، تمرین کاربردی و پیشرفت در مسیر انتخابی.</p></div></div>
        <div className="ry-chips">{skills.map(s=><button key={s.slug} aria-pressed={track===s.slug} className={track===s.slug?"active":""} onClick={()=>open(s.slug)}>{s.title}</button>)}</div>
        <div className="ry-lesson-grid"><div className="ry-card ry-lesson-list"><h2>سرفصل‌ها</h2>{lessons.filter(l=>l.skillSlug===track).map(l=>{const status=progress.find(p=>p.lessonId===l.id)?.status;return <button key={l.id} aria-pressed={selected.id===l.id} className={selected.id===l.id?"active":""} onClick={()=>setLessonId(l.id)}><span className={"ry-lesson-index "+(status==="completed"?"done":"")}>{status==="completed"?<Check size={17}/>:status==="locked"?<Lock size={15}/>:fa(l.orderIndex)}</span><span><strong>{l.title}</strong><small>{fa(l.durationMinutes)} دقیقه</small></span></button>})}</div>
        <article className="ry-card ry-lesson-detail"><div className="ry-lesson-head"><span className="ry-muted-pill">درس {fa(selected.orderIndex)}</span><span><Clock size={16}/> {fa(selected.durationMinutes)} دقیقه</span></div><h2>{selected.title}</h2>{unit&&<div className="ry-dna-note"><div><span className="ry-muted-pill">{unit.level==="foundation"?"مقدماتی":unit.level==="applied"?"کاربردی":"ترکیبی"}</span><h3>هدف یادگیری</h3><p>{unit.objective}</p></div></div>}<div className="ry-reading-stage"><span>۰۱</span><strong>مفهوم اصلی</strong></div><p className="ry-lead">{selected.subtitle}</p><p>{selected.videoSummary}</p><h3>آنچه یاد می‌گیری</h3><ul>{selected.keyTakeaways.map(t=><li key={t}>{t}</li>)}</ul><div className="ry-reading-stage"><span>۰۲</span><strong>از مفهوم به عمل</strong></div><div className="ry-exercise"><h3><Target size={20}/> {selected.exerciseTitle}</h3><p>{selected.exerciseScenario}</p><ol>{selected.exerciseSteps.map(t=><li key={t}>{t}</li>)}</ol></div>{selectedStatus!=="locked"&&<div className="ry-reading-stage"><span>۰۳</span><strong>مرور یادگیری</strong></div>}{selectedStatus!=="locked"&&<AcademyCheck key={unitKey} unitKey={unitKey} onPass={()=>setPassedChecks(old=>old.includes(unitKey)?old:[...old,unitKey])}/>}<div className="ry-lesson-footer"><button className="ry-primary" disabled={!guest.ready||selectedStatus!=="in_progress"||!canComplete} onClick={markLesson}>{selectedStatus==="completed"?<><Check size={18}/> تکمیل شده</>:selectedStatus==="locked"?<><Lock size={16}/> ابتدا درس قبلی را تکمیل کن</>:<>{canComplete?"درس را تکمیل کردم":"ابتدا سؤال مرور را پاسخ بده"} <Check size={18}/></>}</button>{selectedStatus==="completed"&&lessons.some(l=>l.skillSlug===track&&l.orderIndex===selected.orderIndex+1)&&<button className="ry-text-button" onClick={()=>open(track,lessons.find(l=>l.skillSlug===track&&l.orderIndex===selected.orderIndex+1)!.id)}>درس بعدی <ArrowLeft size={17}/></button>}</div></article></div>
      </>}
      {tab==="growth"&&<>
        <div className="ry-page-heading"><div><p className="ry-eyebrow">رشد هدفمند</p><h1>این هفته یک قدم جلوتر</h1><p>هدفت را انتخاب کن، اقدام بعدی را انجام بده و نتیجه‌ات را مرور کن.</p></div></div>
        <div className="ry-chips" aria-label="بخش مسیر رشد"><button className={growthView==="plan"?"active":""} aria-pressed={growthView==="plan"} onClick={()=>setGrowthView("plan")}>برنامه و دفترچه</button><button className={growthView==="analytics"?"active":""} aria-pressed={growthView==="analytics"} onClick={()=>setGrowthView("analytics")}>تحلیل رشد</button></div>
        {growthView==="analytics"?<GrowthAnalytics state={guestState} catalog={guestCatalog} ready={guest.ready} currentDna={dna} baseline={dnaBaseline} onBaseline={setDnaBaseline} onAssess={()=>navigate("dna")} onJournal={()=>setGrowthView("plan")}/>:<>
        <div className="ry-card ry-goal"><span className="ry-stat-icon mint"><Target size={25}/></span><label>دوست داری روی چه چیزی تمرکز کنی؟<span className="ry-select"><select value={goal} disabled={!guest.ready} onChange={e=>guest.save({...guestState,goal:e.target.value})}>{growthGoals.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select><ChevronDown size={18}/></span><small>{dna?.readyForPlan?"هدف انتخابی در اولویت است؛ خودارزیابی این نشست نیز برای مرتب‌سازی سایر مسیرها استفاده می‌شود.":"پیشنهاد فعلاً بر اساس هدف انتخابی است؛ برای شناخت بیشتر، Skill DNA را انجام بده."}</small></label></div>
        <GrowthJournal key={journalReset} weeks={guestState.journal??[]} goal={goal} track={plan.find(p=>p.nextLessonId!==null)?.track??plan[0]?.track??"communication"} ready={guest.ready} remember={guest.remember} onSave={journal=>guest.save({...guestState,journal})} onLearn={slug=>open(slug)} onPractice={openTrackPractice}/>
        <details className="ry-growth-paths"><summary>مشاهده همه مسیرهای آموزشی ({fa(plan.length)})</summary><div className="ry-timeline">{plan.map((p,i)=><article className="ry-card ry-plan" key={p.track}><span className="ry-plan-number">{fa(i+1)}</span><div><small>{p.reason}</small><h3>{skills.find(s=>s.slug===p.track)?.title}</h3><progress className="ry-progress" value={p.completed} max={p.total} aria-label="پیشرفت مسیر"/><p>{fa(p.completed)} از {fa(p.total)} درس تکمیل شده</p></div><button className="ry-primary" onClick={()=>open(p.track,p.nextLessonId??undefined)}>{p.completed===p.total?"مرور مسیر":"ادامه مسیر"} <ArrowLeft size={17}/></button></article>)}</div></details>
        </>}
      </>}
      {tab==="practice"&&<>
        <div className="ry-page-heading"><div><p className="ry-eyebrow">از دانش تا عمل</p><h1>تمرینگاه مهارت‌ها</h1><p>یک موقعیت شبیه‌سازی‌شده انتخاب کن؛ پاسخ بده، واکنش را ببین و دوباره امتحان کن.</p></div></div>
        <div className="ry-lab-categories" aria-label="حوزه تمرین">{([{id:"simulation",title:"مهارت‌های نرم",description:"ارتباط، مرزبندی و اولویت‌بندی",ids:simulations.map(s=>s.id)},{id:"business",title:"Business Lab",description:"فروش، مذاکره قرارداد، مصاحبه و رهبری",ids:businessSimulations.map(s=>s.id)},{id:"quick",title:"تمرین کوتاه",description:"مرور موقعیت‌های تک‌مرحله‌ای",ids:scenarios.map(s=>s.id)}] as const).map(item=><button key={item.id} aria-pressed={practiceMode===item.id} className={practiceMode===item.id?"active":""} onClick={()=>setPracticeMode(item.id)}><strong>{item.title}</strong><span>{item.description}</span><small>{fa(item.ids.filter(id=>practiced.includes(id)).length)} از {fa(item.ids.length)} تمرین انجام شده</small></button>)}</div>
        {practiceMode!=="quick"?<SimulationLab key={practiceMode+":"+labReset} catalog={practiceMode==="business"?businessSimulations:simulations} initialScenarioId={practiceMode==="simulation"?labStart:undefined} ready={guest.ready} completed={practiced} onComplete={finishSimulation}/>:<>
        <div className="ry-chips">{scenarios.map(s=><button key={s.id} aria-pressed={s.id===scenarioId} className={s.id===scenarioId?"active":""} onClick={()=>chooseScenario(s.id)}>{s.title}</button>)}</div>
        <div className="ry-practice-grid"><article className="ry-card ry-scenario"><span className="ry-muted-pill">سناریوی {fa(scenarios.findIndex(s=>s.id===scenarioId)+1)} از {fa(scenarios.length)}</span><h2>{scenario.title}</h2><div className="ry-context">{scenario.context}</div><fieldset disabled={submitted}><legend>در این موقعیت چه پاسخی می‌دهی؟</legend>{scenario.options.map(o=><label key={o.id} className={"ry-option "+(choice===o.id?"selected":"")}><input type="radio" name="scenario" checked={choice===o.id} onChange={()=>setChoice(o.id)}/><span>{o.text}</span></label>)}</fieldset>{result?<div className="ry-feedback" role="status"><h3><Sparkles size={19}/> بازخورد آموزشی</h3><p>{result.feedback}</p><button className="ry-text-button" onClick={()=>{setChoice("");setSubmitted(false);}}><RotateCcw size={16}/> تمرین دوباره</button></div>:<button className="ry-primary" disabled={!guest.ready||!choice} onClick={submitPractice}>دریافت بازخورد <ArrowLeft size={18}/></button>}</article><aside className="ry-card ry-practice-aside"><span className="ry-stat-icon lavender"><Sparkles size={24}/></span><h3>تمرین، نه امتحان</h3><p>اینجا فرصت داری تصمیم‌های مختلف را تجربه کنی. می‌توانی هر سناریو را دوباره انجام بدهی.</p><hr/><h3>پیشرفت یادگیری</h3><progress className="ry-progress" value={quickPracticed.length} max={scenarios.length} aria-label="پیشرفت تمرین‌ها"/><p>{fa(quickPracticed.length)} از {fa(scenarios.length)} موقعیت</p><small>بازخوردها از پیش تدوین شده‌اند؛ مربی هوش مصنوعی هنوز فعال نیست.</small></aside></div></>}
      </>}
      <section id="guest-settings" className="ry-card ry-guest-settings" aria-label="تنظیمات ذخیره پیشرفت"><div className="ry-storage-status"><span className="ry-storage-mark" aria-hidden="true">{guest.remember?<Check size={20}/>:<Lock size={20}/>}</span><div><h3>{guest.remember?"ذخیره محلی فعال":"حالت مهمان"}</h3><p>{guest.remember?"ذخیره محلی فعال است؛ پیشرفت در همین مرورگر باقی می‌ماند.":"در حالت مهمان، پیشرفت فقط تا زمانی که صفحه باز است حفظ می‌شود."}</p><button className="ry-text-button" aria-expanded={settingsDetails} aria-controls="storage-details" onClick={()=>setSettingsDetails(v=>!v)}>{settingsDetails?"بستن جزئیات":"حریم خصوصی و داده‌های من"}</button></div></div><div className="ry-guest-actions">{!guest.remember&&<button className="ry-primary" disabled={!guest.ready} onClick={guest.enable}>ذخیره در این مرورگر</button>}{!confirmClear?<button className="ry-text-button" disabled={!guest.ready} onClick={()=>setConfirmClear(true)}>پاک کردن پیشرفت</button>:<><span>همه پیشرفت مهمان پاک شود؟</span><button className="ry-primary" onClick={()=>{guest.clear();setJournalReset(n=>n+1);setLabReset(n=>n+1);setPassedChecks([]);setDna(null);setDnaBaseline(null);setConfirmClear(false);setChoice("");setSubmitted(false);}}>بله، پاک شود</button><button className="ry-text-button" onClick={()=>setConfirmClear(false)}>انصراف</button></>}</div>{guest.warning&&<p className="ry-storage-warning" role="status">{guest.warning}</p>}<div id="storage-details" className="ry-storage-details" hidden={!settingsDetails}><h3>چه چیزی ذخیره می‌شود؟</h3><p>شناسه درس‌ها، تمرین‌ها، هدف و سوابق ساختاریافته دفترچه رشد. یادداشت آزاد، پاسخ و نتیجه خودارزیابی ذخیره نمی‌شوند. هیچ حساب کاربری یا همگام‌سازی ابری نداریم.</p><h3>محدودیت‌های ذخیره محلی</h3><p>این ذخیره رمزگذاری نشده و در سطح دامنه مشترک است؛ صفحات دیگر همان دامنه ممکن است به آن دسترسی داشته باشند. روی دستگاه مشترک ذخیره را فعال نکن و اطلاعات شخصی یا محرمانه وارد نکن. پاک کردن داده مرورگر ممکن است پیشرفتت را حذف کند.</p></div>{!guest.remember&&<small className="ry-storage-consent">ذخیره اختیاری، بدون رمزگذاری و در دامنه مشترک است؛ روی دستگاه مشترک فعال نکن.</small>}</section>
      <footer className="ry-footer"><span>رویش · مهارت‌هایی برای زندگی</span><span>پیش‌نمایش بدون حساب کاربری و همگام‌سازی ابری.</span></footer>
    </main>
  </div>
 </div>;
}
