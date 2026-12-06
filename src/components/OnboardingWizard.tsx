"use client";

import React, { useState } from "react";
import {
  AVATAR_PRESETS,
  GOAL_PRESETS,
  toPersianDigits,
  toEnglishDigits,
} from "@/lib/rooyesh-data";
import {
  Sparkles,
  Smartphone,
  ShieldCheck,
  Target,
  UserCheck,
  Compass,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Brain,
} from "lucide-react";

interface OnboardingWizardProps {
  initialUserId: number;
  initialPhone?: string;
  initialName?: string;
  initialGoal?: string;
  initialAvatarId?: string;
  startAtStep?: "phone" | "step1";
  onCompletedToAssessment: (updatedState: unknown) => void;
  onCancel?: () => void;
}

export function OnboardingWizard({
  initialUserId,
  initialPhone = "09000000001",
  initialName = "سارا رادمنش",
  initialGoal = GOAL_PRESETS[0],
  initialAvatarId = "cypress",
  startAtStep = "phone",
  onCompletedToAssessment,
  onCancel,
}: OnboardingWizardProps) {
  const [phase, setPhase] = useState<
    "phone" | "otp" | "step1" | "step2" | "step3" | "step4"
  >(startAtStep);

  const [phone, setPhone] = useState(initialPhone);
  const [otpCode, setOtpCode] = useState("12345");
  const [userId, setUserId] = useState<number>(initialUserId);
  const [name, setName] = useState(initialName);
  const [selectedGoal, setSelectedGoal] = useState(initialGoal);
  const [avatarId, setAvatarId] = useState(initialAvatarId);
  const [weeklyDays, setWeeklyDays] = useState(4);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = toEnglishDigits(phone).trim();
    if (!/^09\d{9}$/.test(cleaned)) {
      setErrorMsg("لطفاً یک شماره موبایل معتبر ۱۱ رقمی (شروع با ۰۹) وارد کنید.");
      return;
    }
    setErrorMsg("");
    setPhase("otp");
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (toEnglishDigits(otpCode).trim().length < 4) {
      setErrorMsg("کد تایید ۵ رقمی را وارد کنید (کد آزمایشی: ۱۲۳۴۵)");
      return;
    }
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_otp",
          phone: toEnglishDigits(phone),
          code: toEnglishDigits(otpCode),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.user?.id) {
        setErrorMsg(data?.error || "ورود ناموفق بود.");
        return;
      }
      if (data?.user?.id) {
        setUserId(data.user.id);
        if (data.user.name && data.user.name !== "کاربر جدید رویش") {
          setName(data.user.name);
        }
      }
      setPhase("step1");
    } catch {
      setErrorMsg("خطا در ارتباط با سرور. دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  };

  const handleFinishOnboarding = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete_onboarding",
          userId,
          name: name.trim() || "همراه رویش",
          mainGoal: selectedGoal.trim() || GOAL_PRESETS[0],
          avatarId,
          weeklyTargetDays: weeklyDays,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.user?.id) {
        setErrorMsg(data?.error || "ذخیره اطلاعات ناموفق بود.");
        return;
      }
      onCompletedToAssessment(data);
    } catch {
      setErrorMsg("خطا در ذخیره اطلاعات آنبوردینگ.");
    } finally {
      setLoading(false);
    }
  };

  const stepIndex =
    phase === "step1"
      ? 1
      : phase === "step2"
        ? 2
        : phase === "step3"
          ? 3
          : phase === "step4"
            ? 4
            : 0;

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10">
      <div className="overflow-hidden rounded-3xl border border-[#18221F]/10 bg-white shadow-[0_20px_50px_-15px_rgba(24,34,31,0.09)]">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#F3EFE6] bg-[#FAF8F5] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#146C54] text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-extrabold text-[#18221F]">
                پلتفرم رویش
              </span>
              <p className="text-xs text-[#52605B]">
                باشگاه تمرین و توسعه مهارت‌های نرم
              </p>
            </div>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-[#18221F]/10 bg-white px-3 py-1.5 text-xs font-semibold text-[#52605B] transition hover:bg-[#F3EFE6] hover:text-[#18221F]"
            >
              بازگشت به داشبورد
            </button>
          )}
        </div>

        {/* Progress Stepper for Steps 1 to 4 */}
        {stepIndex > 0 && (
          <div className="border-b border-[#F3EFE6] bg-[#FAF8F5]/60 px-6 py-3">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#52605B]">
              <span>گام {toPersianDigits(stepIndex)} از ۴ در شخصی‌سازی مسیر شما</span>
              <span className="text-[#146C54]">
                {toPersianDigits(stepIndex * 25)}٪ تکمیل شده
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx <= stepIndex ? "bg-[#146C54]" : "bg-[#E5E0D5]"
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        <div className="p-6 sm:p-8">
          {errorMsg && (
            <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {/* PHASE: PHONE INPUT */}
          {phase === "phone" && (
            <form onSubmit={handleRequestOtp} className="animate-fade-in space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#146C54]/10 px-3.5 py-1.5 text-xs font-bold text-[#146C54]">
                <Smartphone className="h-4 w-4" />
                <span>ورود سریع با شماره موبایل</span>
              </div>

              <div>
                <h1 className="text-2xl font-extrabold text-[#18221F]">
                  به «رویش» خوش اومدی 🌱
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#52605B]">
                  جایی که مهارت‌های نرم رو نه با تماشای ویدیوهای طولانی، بلکه با{" "}
                  <strong className="font-bold text-[#18221F]">
                    تمرین عملی روزانه و بازتاب شخصی
                  </strong>{" "}
                  در محیط کار و زندگی یاد می‌گیری.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-[#18221F]">
                  شماره موبایل (ایران)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={toPersianDigits(phone)}
                  onChange={(e) => setPhone(toEnglishDigits(e.target.value))}
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                  className="min-h-[48px] w-full rounded-2xl border border-[#18221F]/15 bg-[#FAF8F5] px-4 py-3 text-center text-lg font-bold tracking-wider text-[#18221F] focus:border-[#146C54] focus:bg-white focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-[#52605B]">
                  یک کد ۵ رقمی تایید برات ارسال می‌شه (در نسخه دمو کد آماده است).
                </p>
              </div>

              <button
                type="submit"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#146C54]/20 transition hover:bg-[#0F5441]"
              >
                <span>دریافت کد تایید (OTP)</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* PHASE: OTP INPUT */}
          {phase === "otp" && (
            <form onSubmit={handleVerifyOtp} className="animate-fade-in space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#D97736]/15 px-3.5 py-1.5 text-xs font-bold text-[#D97736]">
                <ShieldCheck className="h-4 w-4" />
                <span>تایید کد ۵ رقمی پیامک شده</span>
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-[#18221F]">
                  کد تایید رو وارد کن
                </h2>
                <p className="mt-1.5 text-sm text-[#52605B]">
                  کد ۵ رقمی به شماره{" "}
                  <span className="font-bold text-[#18221F]" dir="ltr">
                    {toPersianDigits(phone)}
                  </span>{" "}
                  ارسال شد.
                </p>
              </div>

              <div className="rounded-2xl border border-[#146C54]/20 bg-[#ECFDF5]/70 p-3.5 text-xs text-[#065F46]">
                💡 <strong>راهنمای تست سریع:</strong> کد تایید آزمایشی{" "}
                <span className="font-extrabold underline">۱۲۳۴۵</span> به‌صورت
                خودکار وارد شده است.
              </div>

              <div>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={5}
                  value={toPersianDigits(otpCode)}
                  onChange={(e) => setOtpCode(toEnglishDigits(e.target.value))}
                  className="min-h-[52px] w-full rounded-2xl border border-[#18221F]/20 bg-[#FAF8F5] px-4 py-3 text-center text-2xl font-extrabold tracking-[0.5em] text-[#146C54] focus:border-[#146C54] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#146C54]/20 transition hover:bg-[#0F5441] disabled:opacity-50"
                >
                  <span>{loading ? "در حال ورود..." : "تایید و شروع شخصی‌سازی"}</span>
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPhase("phone")}
                  className="min-h-[48px] rounded-2xl border border-[#18221F]/15 px-4 py-3 text-xs font-bold text-[#52605B] hover:bg-[#F3EFE6]"
                >
                  ویرایش شماره
                </button>
              </div>
            </form>
          )}

          {/* STEP 1: PERSONAL WELCOME & ROOYESH INTRO */}
          {phase === "step1" && (
            <div className="animate-fade-in space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#146C54]/10 px-3.5 py-1.5 text-xs font-bold text-[#146C54]">
                <Sparkles className="h-4 w-4" />
                <span>گام اول: آشنایی و خوش‌آمدگویی</span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold text-[#18221F]">
                  از دیدنت خوشحالیم! اسمت رو چی صدا بزنیم؟
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#52605B]">
                  در رویش قراره هر روز یک قدم کوچک اما واقعی برای ارتقای مهارت‌های
                  حرفه‌ای و ارتباطی‌ت برداری.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-[#18221F]">
                  نام و نام خانوادگی (یا نام دلخواه شما)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً: سارا رادمنش"
                  className="min-h-[48px] w-full rounded-2xl border border-[#18221F]/15 bg-[#FAF8F5] px-4 py-3 text-base font-bold text-[#18221F] focus:border-[#146C54] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Why Rooyesh Method Box */}
              <div className="rounded-2xl border border-[#146C54]/15 bg-[#FAF8F5] p-4 space-y-3">
                <h3 className="text-sm font-extrabold text-[#146C54]">
                  چرا «رویش» با دوره‌های ویدیویی معمولی فرق داره؟
                </h3>
                <div className="grid gap-2.5 text-xs leading-relaxed text-[#52605B]">
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#146C54] text-[11px] font-bold text-white">
                      ۱
                    </span>
                    <p>
                      <strong className="text-[#18221F]">یادگیری میکرو (۸ دقیقه):</strong>{" "}
                      بدون حاشیه‌گویی، فقط تکنیک‌های علمی و کاربردی.
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D97736] text-[11px] font-bold text-white">
                      ۲
                    </span>
                    <p>
                      <strong className="text-[#18221F]">تمرین در دنیای واقعی:</strong>{" "}
                      هر درس یک ماموریت مشخص برای اجرا در محیط کار یا دانشگاه داره.
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-[11px] font-bold text-white">
                      ۳
                    </span>
                    <p>
                      <strong className="text-[#18221F]">بازتاب و خودارزیابی:</strong>{" "}
                      نوشتن اینکه چه کاری انجام دادی و چه حسی داشتی، مهارت رو در ذهنت تثبیت می‌کنه.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPhase("step2")}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#146C54]/20 transition hover:bg-[#0F5441]"
              >
                <span>ادامه: انتخاب هدف اصلی من</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* STEP 2: MAIN GOAL SELECTION (PRESETS + FREE TEXT) */}
          {phase === "step2" && (
            <div className="animate-fade-in space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#D97736]/15 px-3.5 py-1.5 text-xs font-bold text-[#D97736]">
                <Target className="h-4 w-4" />
                <span>گام دوم: قطب‌نمای رشد شخصی</span>
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-[#18221F]">
                  {name} عزیز، مهم‌ترین هدفت در ماه آینده چیه؟
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#52605B]">
                  می‌تونی یکی از دغدغه‌های پرتکرار زیر رو انتخاب کنی یا هدف شخصی خودت رو بنویسی:
                </p>
              </div>

              <div className="space-y-2">
                {GOAL_PRESETS.map((goal, idx) => {
                  const isSelected = selectedGoal === goal;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedGoal(goal)}
                      className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-right text-xs leading-relaxed transition ${
                        isSelected
                          ? "border-[#146C54] bg-[#ECFDF5]/80 font-bold text-[#18221F] shadow-sm"
                          : "border-[#18221F]/10 bg-[#FAF8F5] text-[#52605B] hover:border-[#146C54]/40 hover:bg-white"
                      }`}
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isSelected ? "text-[#146C54]" : "text-slate-300"
                        }`}
                      />
                      <span>{goal}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#18221F]">
                  یا هدف اختصاصی خودت رو اینجا بنویس / ویرایش کن:
                </label>
                <textarea
                  rows={2}
                  value={selectedGoal}
                  onChange={(e) => setSelectedGoal(e.target.value)}
                  placeholder="هدف اصلی من اینه که..."
                  className="w-full rounded-2xl border border-[#18221F]/15 bg-[#FAF8F5] p-3 text-xs font-medium leading-relaxed text-[#18221F] focus:border-[#146C54] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Weekly Commitment Selector */}
              <div className="rounded-2xl border border-[#18221F]/10 bg-[#FAF8F5] p-3.5">
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#18221F]">
                  <Flame className="h-4 w-4 text-[#D97736]" />
                  <span>تعهد تمرین هفتگی (چند روز در هفته تمرین می‌کنی؟)</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[3, 4, 5].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setWeeklyDays(d)}
                      className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                        weeklyDays === d
                          ? "border-[#D97736] bg-[#FFF7ED] text-[#9A3412]"
                          : "border-[#18221F]/10 bg-white text-[#52605B]"
                      }`}
                    >
                      {toPersianDigits(d)} روز در هفته
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setPhase("step1")}
                  className="flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border border-[#18221F]/15 px-4 py-3 text-xs font-bold text-[#52605B] hover:bg-[#F3EFE6]"
                >
                  <ArrowRight className="h-4 w-4" />
                  <span>قبلی</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhase("step3")}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#146C54]/20 transition hover:bg-[#0F5441]"
                >
                  <span>ادامه: انتخاب آواتار</span>
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: AVATAR SELECTION */}
          {phase === "step3" && (
            <div className="animate-fade-in space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#2563EB]/10 px-3.5 py-1.5 text-xs font-bold text-[#2563EB]">
                <UserCheck className="h-4 w-4" />
                <span>گام سوم: انتخاب نماد و آواتار</span>
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-[#18221F]">
                  کدوم نماد بیشتر به روحیه تو نزدیکه؟
                </h2>
                <p className="mt-1 text-xs text-[#52605B]">
                  یکی از آواتارهای اختصاصی رویش رو برای پروفایلت انتخاب کن:
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {AVATAR_PRESETS.map((av) => {
                  const active = avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      className={`flex flex-col items-center rounded-2xl border p-3.5 text-center transition ${
                        active
                          ? "border-[#146C54] bg-[#ECFDF5]/70 ring-2 ring-[#146C54]/20"
                          : "border-[#18221F]/10 bg-[#FAF8F5] hover:bg-white"
                      }`}
                    >
                      <div
                        className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${av.bgGradient} text-2xl shadow-md`}
                      >
                        {av.symbol}
                      </div>
                      <span className="mt-2.5 text-xs font-extrabold text-[#18221F]">
                        {av.name}
                      </span>
                      <span className="mt-0.5 text-[11px] text-[#52605B]">
                        {av.roleTag}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPhase("step2")}
                  className="flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border border-[#18221F]/15 px-4 py-3 text-xs font-bold text-[#52605B] hover:bg-[#F3EFE6]"
                >
                  <ArrowRight className="h-4 w-4" />
                  <span>قبلی</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhase("step4")}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#146C54]/20 transition hover:bg-[#0F5441]"
                >
                  <span>گام آخر: آمادگی آزمون سطح‌سنجی</span>
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: ASSESSMENT BRIEFING & DIRECT LAUNCH */}
          {phase === "step4" && (
            <div className="animate-fade-in space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#146C54]/10 px-3.5 py-1.5 text-xs font-bold text-[#146C54]">
                <Compass className="h-4 w-4" />
                <span>گام چهارم: نقطه شروع هوشمند</span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold text-[#18221F]">
                  آماده‌ای تصویر واقعی مهارت‌هات رو ببینی؟
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#52605B]">
                  قبل از اینکه وارد مسیر یادگیری بشی، یک{" "}
                  <strong className="font-bold text-[#18221F]">
                    آزمون موقعیت‌محور ۱۵ سوالی
                  </strong>{" "}
                  پیش رو داری که کمتر از ۳ دقیقه زمان می‌بره.
                </p>
              </div>

              <div className="rounded-2xl border border-[#146C54]/20 bg-gradient-to-br from-[#ECFDF5] to-[#FAF8F5] p-5 space-y-3.5">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#065F46]">
                  <Brain className="h-5 w-5 text-[#146C54]" />
                  <span>چرا این آزمون اولیه مهمه؟</span>
                </div>
                <ul className="space-y-2.5 text-xs leading-relaxed text-[#18221F]">
                  <li className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#146C54]" />
                    <span>
                      <strong>ترسیم رادار شخصی:</strong> امتیاز دقیق فعلی تو در «ارتباط مؤثر»، «مدیریت زمان و تمرکز» و «هوش هیجانی پایه» مشخص می‌شه.
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#D97736]" />
                    <span>
                      <strong>پیشنهاد مسیر اختصاصی:</strong> بر اساس نتیجه، بهت می‌گیم از کدوم مهارت و کدوم درس شروع کنی تا سریع‌ترین تغییر رو حس کنی.
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
                    <span>
                      <strong>بدون جواب درست و غلط امتحانی:</strong> سوالات بر اساس واکنش واقعی تو در موقعیت‌های روزمره طراحی شدن.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setPhase("step3")}
                  className="flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border border-[#18221F]/15 px-4 py-3 text-xs font-bold text-[#52605B] hover:bg-[#F3EFE6]"
                >
                  <ArrowRight className="h-4 w-4" />
                  <span>قبلی</span>
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleFinishOnboarding}
                  className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-6 py-3.5 text-base font-extrabold text-white shadow-lg shadow-[#146C54]/25 transition hover:bg-[#0F5441] disabled:opacity-50"
                >
                  <span>
                    {loading
                      ? "در حال آماده‌سازی آزمون..."
                      : "شروع مستقیم آزمون اولیه (۱۵ سوال)"}
                  </span>
                  <ArrowLeft className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
