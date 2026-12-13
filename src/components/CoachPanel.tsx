"use client";
import {useEffect,useRef,useState} from "react";
import {Sparkles} from "lucide-react";
type Feedback={criterion:string;evidence:string|null;observation:string;suggestion:string};
type Status={enabled:boolean;remaining:number;model?:string};
export function CoachPanel({scenarioId,turn,answer,labels}:{scenarioId:string;turn:number;answer:string;labels:Record<string,string|undefined>}){
 const [status,setStatus]=useState<Status>({enabled:false,remaining:0});
 const [consent,setConsent]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [result,setResult]=useState<{answer:string;feedback:Feedback[];model:string}|null>(null);
 const controller=useRef<AbortController|null>(null);
 const latest=useRef(answer);
 useEffect(()=>{latest.current=answer;},[answer]);
 useEffect(()=>{
  if(window.location.hostname!=="127.0.0.1")return;
  const c=new AbortController();
  fetch("/_test/coach",{signal:c.signal,cache:"no-store",credentials:"same-origin"}).then(r=>r.ok?r.json():null).then(s=>{if(s&&typeof s.enabled==="boolean"&&typeof s.remaining==="number")setStatus(s);}).catch(()=>{});
  return()=>{c.abort();controller.current?.abort();};
 },[]);
 async function ask(){
  if(!status.enabled||!status.remaining||!consent||busy||answer.trim().length<10)return;
  const submitted=answer.trim();
  const c=new AbortController();controller.current=c;
  setConsent(false);setBusy(true);setError("");setResult(null);
  try{
   const r=await fetch("/_test/coach",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({scenarioId,turn,answer:submitted,consent:true}),signal:c.signal});
   if(!r.ok)throw Error(r.status===429?"سقف آزمایشی یا سهمیه مدل پر شده است؛ از تمرین آفلاین استفاده کن.":"مربی در دسترس نیست یا بازخورد معتبر دریافت نشد؛ تمرین آفلاین ادامه دارد.");
   const data=await r.json();
   if(!Array.isArray(data.feedback)||typeof data.model!=="string")throw Error("بازخورد معتبر دریافت نشد.");
   if(!c.signal.aborted&&latest.current.trim()===submitted)setResult({answer:submitted,feedback:data.feedback,model:data.model});
  }catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:"خطا در دریافت بازخورد");}
  finally{if(!c.signal.aborted){setBusy(false);try{const r=await fetch("/_test/coach",{cache:"no-store",credentials:"same-origin",signal:c.signal});if(r.ok)setStatus(await r.json());}catch{}}}
 }
 return <section className="ry-academy-check"><h3><Sparkles size={18}/> مربی هوشمند رویش</h3>{!status.enabled?<p>در نسخه عمومی، مربی زنده فعال نیست. از چک‌لیست خودبازبینی و بازخورد سناریو استفاده کن. مدل در محیط تست محلی قابل فعال‌سازی است.</p>:<><p>مدل GPT-OSS-120B · بازخورد آموزشی آزمایشی، بدون نمره شایستگی. {status.remaining} درخواست محلی باقی مانده.</p><label className="ry-check"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> رضایت دارم فقط پاسخ فرضی فعلی و متن سناریو برای تحلیل به Cloudflare ارسال شود. اطلاعات شخصی یا محرمانه وارد نکرده‌ام.</label><button className="ry-primary" disabled={busy||!consent||!status.remaining||answer.trim().length<10} onClick={ask}>{busy?"در حال دریافت بازخورد…":"تحلیل پاسخ آزاد"}</button>{error&&<p role="status">{error}</p>}{result&&result.answer===answer.trim()&&<div className="ry-feedback" role="status"><h3>بازخورد مدل — نیازمند بررسی</h3>{result.feedback.map(f=><div key={f.criterion}><strong>{labels[f.criterion]??f.criterion}</strong><p>{f.evidence?"عبارت پاسخ: «"+f.evidence+"»":"شاهد مستقیمی در پاسخ پیدا نشد."}</p><p>{f.observation}</p><p>پیشنهاد تمرین: {f.suggestion}</p></div>)}<small>نتیجه برای همین پاسخ است و به‌عنوان امتیاز یا پیشرفت ذخیره نمی‌شود.</small></div>}</>}</section>;
}
