"use client";
import {useEffect,useState} from "react";
import type {CoachMessage,CoachTurn} from "@/lib/domain/coach";
type Scenario={id:string;title:string;role:string;opening:string;rubric:readonly string[]};
type Session={id:number;scenarioId:string;messages:CoachMessage[];feedback:CoachTurn;source:string;updatedAt:string};
export function CoachView({enabled}:{enabled:boolean}){
 const [scenarios,setScenarios]=useState<Scenario[]>([]),[sessions,setSessions]=useState<Session[]>([]),[selected,setSelected]=useState(""),[session,setSession]=useState<Session|null>(null),[message,setMessage]=useState(""),[consent,setConsent]=useState(false),[available,setAvailable]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{const c=new AbortController();fetch("/api/coach",{signal:c.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);setScenarios(d.scenarios);setSessions(d.sessions);setAvailable(d.externalAvailable);}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[]);
 const scenario=scenarios.find(s=>s.id===selected);
 const messages=session?.messages??(scenario?[{role:"partner",text:scenario.opening}]:[]);
 async function send(){if(!scenario||busy||!enabled||!message.trim())return;setBusy(true);setError("");try{
 const r=await fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"turn",scenarioId:scenario.id,sessionId:session?.id,expectedUpdatedAt:session?.updatedAt,message,externalConsent:consent})});const d=await r.json();if(!r.ok)throw Error(d.error);setSession(d.session);setSessions(p=>[d.session,...p.filter(s=>s.id!==d.session.id)].slice(0,20));setMessage("");setConsent(false);
 }catch(e){setError(e instanceof Error?e.message:"خطا");}finally{setBusy(false);}}
 async function remove(id:number){if(busy)return;setBusy(true);setError("");try{const r=await fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"delete",sessionId:id})});if(!r.ok)throw Error((await r.json()).error);setSessions(p=>p.filter(s=>s.id!==id));if(session?.id===id){setSession(null);setMessage("");setConsent(false);}}catch(e){setError(e instanceof Error?e.message:"خطا");}finally{setBusy(false);}}
 return <section className="space-y-5"><header><h1 className="text-2xl font-bold text-[#146C54]">مربی گفت‌وگو</h1><p className="text-sm mt-2">تمرین متنی موقعیت‌های حرفه‌ای. بازخورد آموزشی است، نه تشخیص یا نمره معتبر مهارت.</p></header>
 {!enabled&&<p className="rounded-xl bg-amber-50 p-3">ابتدا سطح‌سنجی را کامل کنید.</p>}
 <div className="flex flex-wrap gap-2">{scenarios.map(s=><button key={s.id} disabled={busy} onClick={()=>{setSelected(s.id);setSession(null);setMessage("");setConsent(false);}} className="rounded-xl border bg-white p-3">{s.title}</button>)}</div>
 {scenario&&<article className="space-y-4 rounded-2xl border bg-white p-5"><h2 className="font-bold">{scenario.title} · نقش: {scenario.role}</h2><p className="text-sm">معیارها: {scenario.rubric.join("، ")}</p>
 <div className="space-y-3">{messages.map((m,i)=><div key={i} className={m.role==="user"?"rounded-xl bg-[#ECFDF5] p-3":"rounded-xl bg-[#F3EFE6] p-3"}><strong className="text-xs">{m.role==="user"?"شما":scenario.role}</strong><p className="whitespace-pre-wrap">{m.text}</p></div>)}</div>
 {session&&<div className="rounded-xl border p-3 text-sm space-y-2"><strong>{session.source==="gemini"?"بازخورد مدل Gemini":"راهنمای از پیش نوشته‌شده (بدون AI)"}</strong>{session.feedback.feedback.map((x,i)=><p key={i}>{x}</p>)}<p>{session.feedback.nextStep}</p></div>}
 {available&&<label className="flex gap-2 text-sm"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>با ارسال متن این مکالمه به Gemini برای دریافت بازخورد موافقم. اطلاعات واقعی یا حساس وارد نمی‌کنم.</label>}
 {messages.length>=12?<p>این تمرین به پایان رسید. برای شروع دوباره سناریو را انتخاب کنید.</p>:<><textarea aria-label="پاسخ شما" value={message} maxLength={2000} disabled={busy||!enabled} onChange={e=>setMessage(e.target.value)} rows={4} className="w-full rounded-xl border p-3"/><button disabled={busy||!enabled||message.trim().length<2} onClick={()=>void send()} className="rounded-xl bg-[#146C54] p-3 text-white disabled:opacity-40">{busy?"در حال پردازش":"ارسال پاسخ"}</button></>}</article>}
 {error&&<p role="alert" className="text-red-700">{error}</p>}
 <section className="space-y-2"><h2 className="font-bold">گفت‌وگوهای ذخیره‌شده</h2>{sessions.map(s=><div key={s.id} className="flex justify-between rounded-xl border bg-white p-3"><button disabled={busy} onClick={()=>{setSelected(s.scenarioId);setSession(s);setMessage("");setConsent(false);}}>{scenarios.find(x=>x.id===s.scenarioId)?.title??s.scenarioId}</button><button disabled={busy} onClick={()=>void remove(s.id)} className="text-red-700">حذف</button></div>)}</section></section>;
}
