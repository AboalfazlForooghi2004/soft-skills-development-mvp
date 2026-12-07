"use client";
import {useEffect,useState} from "react";
type Challenge={id:string;title:string;task:string;prompt:string;skill:string};
type Entry={challengeId:string;status:"started"|"completed";evidence:string|null};
export function ChallengesView({enabled}:{enabled:boolean}){
 const [items,setItems]=useState<Challenge[]>([]),[entries,setEntries]=useState<Entry[]>([]),[drafts,setDrafts]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 useEffect(()=>{const c=new AbortController();fetch("/api/challenges",{signal:c.signal}).then(async res=>{const d=await res.json();if(!res.ok)throw Error(d.error);setItems(d.challenges);setEntries(d.entries);}).catch(e=>{if(!c.signal.aborted)setError(e.message);}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[]);
 async function act(challengeId:string,action:string){if(busy)return;setBusy(true);setError("");try{
 const res=await fetch("/api/challenges",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({challengeId,action,evidence:drafts[challengeId]})});
 const d=await res.json();if(!res.ok)throw Error(d.error);setEntries(prev=>d.deleted?prev.filter(e=>e.challengeId!==challengeId):[...prev.filter(e=>e.challengeId!==challengeId),d.entry]);setDrafts(prev=>({...prev,[challengeId]:""}));
 }catch(e){setError(e instanceof Error?e.message:"خطا");}finally{setBusy(false);}}
 return <section className="space-y-4"><header><h1 className="text-2xl font-bold text-[#146C54]">چالش‌های دنیای واقعی</h1><p className="text-sm mt-2">تمرین خارج از پلتفرم و ثبت تجربه شخصی. از نام یا اطلاعات حساس افراد استفاده نکن. این گزارش‌ها خوداظهاری‌اند و امتیاز مهارت را تغییر نمی‌دهند.</p></header>
 {!enabled&&<p>ابتدا سطح‌سنجی را کامل کنید.</p>}{loading&&<p role="status">در حال دریافت چالش‌ها...</p>}{error&&<p role="alert" className="text-red-700">{error}</p>}
 {items.map(c=>{const entry=entries.find(e=>e.challengeId===c.id);return <article key={c.id} className="space-y-3 rounded-2xl border bg-white p-5"><h2 className="font-bold">{c.title}</h2><p className="text-sm">{c.task}</p>
 {!entry?<button disabled={busy||!enabled} onClick={()=>void act(c.id,"start")} className="rounded-xl bg-[#146C54] px-4 py-2 text-white disabled:opacity-40">شروع چالش</button>:entry.status==="started"?<><label className="block text-sm">{c.prompt}<textarea rows={4} maxLength={2000} value={drafts[c.id]??""} onChange={e=>setDrafts(p=>({...p,[c.id]:e.target.value}))} disabled={busy} className="w-full border rounded-xl p-3 mt-2"/></label><button disabled={busy||!enabled||(drafts[c.id]??"").trim().length<20} onClick={()=>void act(c.id,"complete")} className="rounded-xl bg-[#146C54] px-4 py-2 text-white disabled:opacity-40">ثبت تجربه و تکمیل</button></>:<><p className="text-sm font-bold text-[#146C54]">تکمیل‌شده (خوداظهاری)</p><p className="whitespace-pre-wrap text-sm">{entry.evidence}</p></>}
 {entry&&<button disabled={busy} onClick={()=>{if(window.confirm("گزارش این چالش حذف شود؟"))void act(c.id,"delete");}} className="block text-sm text-red-700 underline">حذف ثبت چالش</button>}</article>})}</section>;
}
