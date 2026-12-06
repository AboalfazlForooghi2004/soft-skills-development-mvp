"use client";
import {useEffect,useState} from "react";
import type {Scenario} from "@/lib/domain/practice";
type Revision={id:number;scenarioId:string;version:number;status:string;content:Scenario;updatedAt:string};
const template:Scenario={id:"new-scenario",title:"",context:"",options:[{id:"a",text:"",feedback:"",recommended:true},{id:"b",text:"",feedback:"",recommended:false}]};
export function ContentEditor(){
 const [rows,setRows]=useState<Revision[]>([]),[text,setText]=useState(JSON.stringify(template,null,2)),[selected,setSelected]=useState<Revision|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){const res=await fetch("/api/admin/content");const data=await res.json();if(!res.ok)throw Error(data.error);setRows(data.versions);}
 useEffect(()=>{void load().catch(e=>setError(e.message));},[]);
 async function act(action:string){
  setBusy(true);setError("");setNotice("");
  try{
   const content=action==="create"||action==="edit"?JSON.parse(text):undefined;
   const res=await fetch("/api/admin/content",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,id:selected?.id,expectedUpdatedAt:selected?.updatedAt,content})});
   const data=await res.json();if(!res.ok)throw Error(data.error);
   setSelected(data.row);setText(JSON.stringify(data.row.content,null,2));await load();setNotice("تغییر ثبت شد");
  }catch(e){setError(e instanceof Error?e.message:"خطا");}finally{setBusy(false);}
 }
 return <main className="mx-auto max-w-5xl space-y-4 p-6"><header><a href="/" className="text-sm underline">بازگشت به رویش</a><h1 className="text-2xl font-bold text-[#146C54]">مدیریت محتوای تمرینگاه</h1><p className="text-sm">پنل توسعه محلی · ویرایش ساختاریافته JSON · نسخه منتشرشده فقط با ساخت نسخه جدید تغییر می‌کند.</p></header>
 <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={()=>{setSelected(null);setText(JSON.stringify(template,null,2));}} className="border rounded-xl p-2">پیش‌نویس جدید</button>{rows.map(r=><button disabled={busy} key={r.id} onClick={()=>{setSelected(r);setText(JSON.stringify(r.content,null,2));setError("");}} className="border rounded-xl p-2 text-sm">{r.content.title} · v{r.version} · {r.status}</button>)}</div>
 <textarea dir="ltr" aria-label="JSON محتوا" rows={22} value={text} readOnly={busy||!!selected&&selected.status!=="draft"} onChange={e=>setText(e.target.value)} className="w-full border rounded-xl bg-white p-3 font-mono text-sm"/>
 <div className="flex flex-wrap gap-2">{(selected?.status==="draft"?[["edit","ذخیره"],["submit","ارسال برای بازبینی"]]:selected?.status==="review"?[["return","بازگشت به پیش‌نویس"],["publish","انتشار"]]:selected?.status==="published"?[["archive","آرشیو"],["create","ساخت نسخه بعدی"]]:[["create","ساخت پیش‌نویس"]]).map(([a,label])=><button key={a} disabled={busy} onClick={()=>void act(a)} className="bg-[#146C54] rounded-xl px-3 py-2 text-white disabled:opacity-50">{label}</button>)}</div>
 {error&&<p role="alert" className="text-red-700">{error}</p>}{notice&&<p role="status">{notice}</p>}</main>;
}
