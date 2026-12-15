"use client";
import {useEffect,useRef,useState} from "react";
import {criteria,type Simulation} from "@/lib/domain/simulation";
import {toPersianDigits as fa} from "@/lib/rooyesh-data";
// Only the public Worker origin is embedded in the Pages bundle; never an API key.
const rawBackend=process.env.NEXT_PUBLIC_ROOYESH_AI_BACKEND_URL??"";
const backend=/^https:\/\/rooyesh-pilot\.[a-z0-9-]+\.workers\.dev\/?$/.test(rawBackend)?rawBackend.replace(/\/$/,""):"";
const PILOT=Boolean(backend);
let pilotInvite=""; // memory only, never persisted or placed in URLs
const endpoint=(name:string)=>PILOT?backend+"/_pilot/"+name:"/_test/"+name;
function aiFetch(name:string,options:RequestInit={}){if(!PILOT)return fetch(endpoint(name),options);return fetch(endpoint(name),{...options,method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+pilotInvite},body:options.body??"{}",credentials:"omit",redirect:"error",cache:"no-store"});}
type Entry={answer:string;reply:string};
type ReviewItem={criterion:string;turn:number;evidence:string;observation:string};
type Review={strength:ReviewItem|null;improvement:ReviewItem;practice:string};
export function AiRoleplay({sim}:{sim:Simulation}){
 const [status,setStatus]=useState({enabled:false,remaining:0});
 const [invite,setInvite]=useState("");
 const [checking,setChecking]=useState(false);
 const [history,setHistory]=useState<Entry[]>([]),[answer,setAnswer]=useState(""),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [review,setReview]=useState<Review|null>(null);
 const [reviewConsent,setReviewConsent]=useState(false);
 const controller=useRef<AbortController|null>(null);
 const inFlight=useRef(false);
 useEffect(()=>{if(PILOT&&!pilotInvite)return;if(!PILOT&&location.hostname!=="127.0.0.1")return;const c=new AbortController();aiFetch(PILOT?"status":"roleplay",{signal:c.signal,cache:"no-store",credentials:"same-origin"}).then(r=>r.ok?r.json():null).then(s=>{if(s&&typeof s.enabled==="boolean"&&typeof s.remaining==="number")setStatus(s);}).catch(()=>{});return()=>{c.abort();controller.current?.abort();};},[]);
 async function unlock(){
  if(!PILOT||checking||!/^ry_[A-Za-z0-9_-]{32}$/.test(invite.trim()))return;
  setChecking(true);setError("");pilotInvite=invite.trim();
  try{const r=await aiFetch("status");if(!r.ok)throw Error("کد دعوت معتبر نیست یا پایلوت فعال نیست.");const data=await r.json();if(data.enabled!==true||!Number.isInteger(data.remaining))throw Error("پایلوت فعال نیست.");setStatus(data);setInvite("");}catch(e){pilotInvite="";setError(e instanceof Error?e.message:"خطای ارتباط");}finally{setChecking(false);}
 }
 async function send(){
  if(inFlight.current||!status.enabled||!status.remaining||!consent||answer.trim().length<10||history.length>=3)return;
  inFlight.current=true;const c=new AbortController();controller.current=c;const submitted=answer.trim();setBusy(true);setConsent(false);setError("");
  try{const r=await aiFetch("roleplay",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",signal:c.signal,body:JSON.stringify({scenarioId:sim.id,history,answer:submitted,consent:true})});
   if(!r.ok)throw Error(r.status===429?"سقف درخواست یا فاصله زمانی مجاز رعایت نشده است.":"پاسخ معتبر دریافت نشد؛ متن تو حفظ شده است.");
   const data=await r.json();if(typeof data.reply!=="string"||data.reply.length>500||data.turn!==history.length+1||data.complete!==(history.length===2))throw Error("پاسخ معتبر نیست.");
   if(!c.signal.aborted){setHistory(old=>[...old,{answer:submitted,reply:data.reply}]);setAnswer("");}
  }catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:"خطای ارتباط");}
  finally{if(!c.signal.aborted){try{const r=await aiFetch(PILOT?"status":"roleplay",{cache:"no-store",credentials:"same-origin",signal:c.signal});if(r.ok)setStatus(await r.json());}catch{}setBusy(false);inFlight.current=false;}}
 }
 async function askReview(){
  if(inFlight.current||!status.enabled||!status.remaining||!reviewConsent||history.length!==3||review)return;
  inFlight.current=true;const c=new AbortController();controller.current=c;setBusy(true);setReviewConsent(false);setError("");
  try{
   const r=await aiFetch("roleplay-review",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",signal:c.signal,body:JSON.stringify({scenarioId:sim.id,history,consent:true})});
   if(!r.ok)throw Error(r.status===429?"سقف درخواست یا فاصله زمانی مجاز رعایت نشده است.":"بازخورد معتبر دریافت نشد؛ مکالمه تو حفظ شده است.");
   const data=await r.json();const labels=sim.criterionLabels??criteria;
   const valid=(x:ReviewItem)=>x&&typeof x.criterion==="string"&&Object.hasOwn(labels,x.criterion)&&Number.isInteger(x.turn)&&x.turn>=1&&x.turn<=3&&typeof x.evidence==="string"&&!!x.evidence.trim()&&history[x.turn-1].answer.includes(x.evidence)&&typeof x.observation==="string"&&x.observation.length<=300;
   if(!valid(data.improvement)||(data.strength!==null&&!valid(data.strength))||typeof data.practice!=="string"||data.practice.length>300)throw Error("بازخورد معتبر نیست.");
   if(!c.signal.aborted)setReview({strength:data.strength,improvement:data.improvement,practice:data.practice});
  }catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:"خطای ارتباط");}
  finally{if(!c.signal.aborted){try{const r=await aiFetch(PILOT?"status":"roleplay",{cache:"no-store",credentials:"same-origin",signal:c.signal});if(r.ok)setStatus(await r.json());}catch{}setBusy(false);inFlight.current=false;}}
 }
 return <article className="ry-card ry-free-rehearsal"><h2>{sim.title}</h2><p>{sim.context}</p><p>نقش‌آفرینی آزمایشی AI · سه نوبت · بدون نمره یا ثبت پیشرفت</p>{!status.enabled?(PILOT?<div><p>پایلوت محدود بزرگسالان؛ فقط موقعیت فرضی، بدون نام و اطلاعات خصوصی. کد دعوت را وارد کن.</p><label>کد دعوت<input type="password" autoComplete="off" maxLength={35} value={invite} onChange={e=>setInvite(e.target.value)}/></label><button className="ry-primary" disabled={checking||!/^ry_[A-Za-z0-9_-]{32}$/.test(invite.trim())} onClick={unlock}>فعال‌سازی دسترسی آزمایشی</button>{error&&<p role="status">{error}</p>}</div>:<p role="status">مکالمه زنده فقط در محیط تست محلی احراز هویت‌شده فعال می‌شود. در نسخه عمومی از پاسخ آزاد یا تمرین هدایت‌شده استفاده کن.</p>):<><p>درخواست باقی‌مانده: {fa(status.remaining)}. سهمیه واقعی Cloudflare جداست.</p><div className="ry-dialogue-peer"><small>{sim.role} · شروع</small><p>{sim.turns[0].prompt}</p></div>{history.map((h,i)=><div className="ry-dialogue" key={i}><div className="ry-dialogue-user"><small>تو</small><p>{h.answer}</p></div><div className="ry-dialogue-peer"><small>{sim.role} · AI</small><p>{h.reply}</p></div></div>)}{history.length===3?<div role="status" className="ry-feedback"><h3>مکالمه آزمایشی پایان یافت</h3><p>پاسخ‌های مدل ممکن است اشتباه باشند؛ این نتیجه ارزیابی مهارت نیست.</p><section className="ry-free-review"><h3>مربی شخصی — مرور سه پاسخ</h3><p>مربی به عبارت‌های خودت استناد می‌کند؛ بازخورد آزمایشی است، نه نمره مهارت. فقط یک درخواست اضافه از سهمیه مشترک مصرف می‌شود.</p>{review?<><div>{review.strength?<><strong>نقطه قوت مشاهده‌شده · نوبت {fa(review.strength.turn)}</strong><p>«{review.strength.evidence}»</p><p>{review.strength.observation}</p></>:<p>نقطه قوت مستند مشخصی گزارش نشد.</p>}</div><div><strong>فرصت بهبود · نوبت {fa(review.improvement.turn)}</strong><p>«{review.improvement.evidence}»</p><p>{review.improvement.observation}</p></div><div><strong>تمرین بعدی</strong><p>{review.practice}</p></div></>:<><label className="ry-check"><input type="checkbox" checked={reviewConsent} disabled={busy} onChange={e=>setReviewConsent(e.target.checked)}/> رضایت دارم سه پاسخ فرضی و واکنش‌های مدل برای بررسی به Cloudflare ارسال شوند.</label><button className="ry-primary" disabled={busy||!reviewConsent||!status.remaining} onClick={askReview}>{busy?"در حال مرور مکالمه…":"دریافت بازخورد شخصی"}</button></>}</section></div>:<><label className="ry-rehearsal">پاسخ تو<textarea disabled={busy} maxLength={500} value={answer} onChange={e=>{setAnswer(e.target.value);setConsent(false);}}/></label><label className="ry-check"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> رضایت دارم متن فرضی سناریو، پاسخ فعلی و تاریخچه همین مکالمه برای Cloudflare ارسال شوند؛ اطلاعات خصوصی وارد نکرده‌ام.</label><button className="ry-primary" disabled={busy||!consent||!status.remaining||answer.trim().length<10} onClick={send}>{busy?"در حال دریافت واکنش…":"ارسال پاسخ به شخصیت"}</button></>}{error&&<p role="status">{error}</p>}<button className="ry-text-button" disabled={busy} onClick={()=>{setHistory([]);setAnswer("");setConsent(false);setReview(null);setReviewConsent(false);setError("");}}>پاک کردن مکالمه و شروع دوباره</button></>}<small>تاریخچه و بازخورد فقط در حافظه صفحه‌اند؛ ارسال به Cloudflare با رضایت هر نوبت و مرور انجام می‌شود. با خروج پاک می‌شوند؛ ارائه‌دهنده سیاست نگهداری خودش را دارد.</small></article>;
}
