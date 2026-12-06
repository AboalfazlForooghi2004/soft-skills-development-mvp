"use client";
import { useState, type FormEvent } from "react";
export function DemoLogin() {
  const [number, setNumber] = useState("09000000001");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const res = await fetch("/api/auth/otp", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({action:"verify_otp",phone:number,code})});
      if (!res.ok) { const result = await res.json(); setError(result.error || "ورود ناموفق بود"); return; }
      window.location.reload();
    } catch { setError("ارتباط با سرور برقرار نشد"); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-md p-6 sm:py-16">
    <form onSubmit={submit} className="space-y-5 rounded-3xl border border-[#146C54]/20 bg-white p-8">
      <h1 className="text-3xl font-bold text-[#146C54]">رویش</h1>
      <p className="text-sm">نسخه توسعه محلی؛ فقط اطلاعات ساختگی وارد کنید. کد آزمایشی: ۱۲۳۴۵. برای حساب جداگانه چهار رقم آخر شماره را تغییر دهید.</p>
      <label className="block text-sm">شماره آزمایشی<input required dir="ltr" inputMode="numeric" value={number} onChange={e=>setNumber(e.target.value)} className="mt-2 w-full rounded-xl border p-3"/></label>
      <label className="block text-sm">کد آزمایشی<input required dir="ltr" inputMode="numeric" value={code} onChange={e=>setCode(e.target.value)} className="mt-2 w-full rounded-xl border p-3"/></label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-[#146C54] p-3 text-white">{busy ? "در حال ورود..." : "ورود آزمایشی"}</button>
    </form>
  </main>;
}
