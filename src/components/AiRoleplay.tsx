"use client";
import {useEffect,useRef,useState} from "react";
import type {Simulation} from "@/lib/domain/simulation";
import {toPersianDigits as fa} from "@/lib/rooyesh-data";
type Entry={answer:string;reply:string};
export function AiRoleplay({sim}:{sim:Simulation}){
 const [status,setStatus]=useState({enabled:false,remaining:0});
 const [history,setHistory]=useState<Entry[]>([]),[answer,setAnswer]=useState(""),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const controller=useRef<AbortController|null>(null);
 const inFlight=useRef(false);
 useEffect(()=>{if(location.hostname!=="127.0.0.1")return;const c=new AbortController();fetch("/_test/roleplay",{signal:c.signal,cache:"no-store",credentials:"same-origin"}).then(r=>r.ok?r.json():null).then(s=>{if(s&&typeof s.enabled==="boolean"&&typeof s.remaining==="number")setStatus(s);}).catch(()=>{});return()=>{c.abort();controller.current?.abort();};},[]);
 async function send(){
  if(inFlight.current||!status.enabled||!status.remaining||!consent||answer.trim().length<10||history.length>=3)return;
  inFlight.current=true;const c=new AbortController();controller.current=c;const submitted=answer.trim();setBusy(true);setConsent(false);setError("");
  try{const r=await fetch("/_test/roleplay",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",signal:c.signal,body:JSON.stringify({scenarioId:sim.id,history,answer:submitted,consent:true})});
   if(!r.ok)throw Error(r.status===429?"سقف درخواست یا فاصله زمانی مجاز رعایت نشده است.":"پاسخ معتبر دریافت نشد؛ متن تو حفظ شده است.");
   const data=await r.json();if(typeof data.reply!=="string"||data.reply.length>500||data.turn!==history.length+1||data.complete!==(history.length===2))throw Error("پاسخ معتبر نیست.");
   if(!c.signal.aborted){setHistory(old=>[...old,{answer:submitted,reply:data.reply}]);setAnswer("");}
  }catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:"خطای ارتباط");}
  finally{if(!c.signal.aborted){try{const r=await fetch("/_test/roleplay",{cache:"no-store",credentials:"same-origin",signal:c.signal});if(r.ok)setStatus(await r.json());}catch{}setBusy(false);inFlight.current=false;}}
 }
 return <article className="ry-card ry-free-rehearsal"><h2>{sim.title}</h2><p>{sim.context}</p><p>نقش‌آفرینی آزمایشی AI · سه نوبت · بدون نمره یا ثبت پیشرفت</p>{!status.enabled?<p role="status">مکالمه زنده فقط در محیط تست محلی احراز هویت‌شده فعال می‌شود. در نسخه عمومی از پاسخ آزاد یا تمرین هدایت‌شده استفاده کن.</p>:<><p>درخواست باقی‌مانده در این فرایند: {fa(status.remaining)}. سهمیه واقعی Cloudflare جداست.</p><div className="ry-dialogue-peer"><small>{sim.role} · شروع</small><p>{sim.turns[0].prompt}</p></div>{history.map((h,i)=><div className="ry-dialogue" key={i}><div className="ry-dialogue-user"><small>تو</small><p>{h.answer}</p></div><div className="ry-dialogue-peer"><small>{sim.role} · AI</small><p>{h.reply}</p></div></div>)}{history.length===3?<div role="status" className="ry-feedback"><h3>مکالمه آزمایشی پایان یافت</h3><p>پاسخ‌های مدل ممکن است اشتباه باشند؛ این نتیجه ارزیابی مهارت نیست.</p></div>:<><label className="ry-rehearsal">پاسخ تو<textarea disabled={busy} maxLength={500} value={answer} onChange={e=>{setAnswer(e.target.value);setConsent(false);}}/></label><label className="ry-check"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> رضایت دارم متن فرضی سناریو، پاسخ فعلی و تاریخچه همین مکالمه برای Cloudflare ارسال شوند؛ اطلاعات خصوصی وارد نکرده‌ام.</label><button className="ry-primary" disabled={busy||!consent||!status.remaining||answer.trim().length<10} onClick={send}>{busy?"در حال دریافت واکنش…":"ارسال پاسخ به شخصیت"}</button></>}{error&&<p role="status">{error}</p>}<button className="ry-text-button" disabled={busy} onClick={()=>{setHistory([]);setAnswer("");setConsent(false);setError("");}}>پاک کردن مکالمه و شروع دوباره</button></>}<small>تاریخچه فقط در حافظه صفحه است؛ ارسال به ارائه‌دهنده با رضایت هر نوبت انجام می‌شود. با خروج پاک می‌شود.</small></article>;
}
