"use client";
import {useState} from "react";
import {skillCategories,normalizeSearch} from "@/lib/domain/catalog";
import type {SkillItem,LessonItem,ProgressItem} from "@/components/LearningPathView";
type Props={skills:SkillItem[];lessons:LessonItem[];progress:ProgressItem[];onOpen:(slug:string)=>void};
export function SkillLibrary({skills,lessons,progress,onOpen}:Props){
  const [query,setQuery]=useState("");
  const [availableOnly,setAvailableOnly]=useState(false);
  const search=normalizeSearch(query);
  const categories=skillCategories.filter(c=>{
    const tracks=skills.filter(s=>(c.tracks as readonly string[]).includes(s.slug));
    return (!availableOnly||tracks.length>0)&&normalizeSearch([c.title,c.description,...tracks.flatMap(s=>[s.title,s.description])].join(" ")).includes(search);
  });
  return <section className="space-y-5">
    <header><h1 className="text-2xl font-extrabold text-[#146C54]">کتابخانه مهارت‌ها</h1><p className="mt-2 text-sm text-[#52605B]">مسیر رشد خود را کشف کن؛ مهارت‌های آماده تمرین از برنامه آینده جدا هستند.</p></header>
    <div className="flex flex-wrap gap-3 rounded-2xl border bg-white p-4">
      <label className="flex-1 text-sm">جست‌وجوی مهارت<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="مثلاً مذاکره" className="mt-2 w-full rounded-xl border p-3"/></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={availableOnly} onChange={e=>setAvailableOnly(e.target.checked)}/> فقط مسیرهای آماده</label>
    </div>
    {!categories.length&&<p role="status" className="rounded-xl border p-5 text-sm">مهارتی با این جست‌وجو پیدا نشد.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {categories.map(c=>{
      const tracks=skills.filter(s=>(c.tracks as readonly string[]).includes(s.slug));
      return <article key={c.id} className="space-y-3 rounded-3xl border border-[#146C54]/15 bg-white p-5">
        <h2 className="font-bold text-[#146C54]">{c.title}</h2><p className="text-sm text-[#52605B]">{c.description}</p>
        {!tracks.length&&<p className="text-xs text-[#52605B]">در برنامه توسعه · هنوز محتوای آماده ندارد</p>}
        {tracks.map(s=>{
          const items=lessons.filter(l=>l.skillSlug===s.slug);
          const completed=items.filter(l=>progress.some(p=>p.lessonId===l.id&&p.status==="completed")).length;
          return <div key={s.slug} className="space-y-2 border-t pt-3"><h3 className="text-sm font-bold">{s.title}</h3>
            <p className="text-xs">{completed} از {items.length} درس تکمیل شده</p>
            <progress className="w-full accent-[#146C54]" value={completed} max={Math.max(items.length,1)} aria-label={s.title}/>
            <button type="button" onClick={()=>onOpen(s.slug)} className="w-full rounded-xl bg-[#146C54] p-2 text-sm text-white">مشاهده مسیر</button></div>;
        })}
      </article>;
    })}
    </div>
  </section>;
}
