"use client";

import React, { useState } from "react";
import {
  AVATAR_PRESETS,
  STREAK_MILESTONES,
  toPersianDigits,
} from "@/lib/rooyesh-data";
import {
  Bell,
  Flame,
  Star,
  BookOpen,
  CheckCircle2,
  Sparkles,
  Award,
  Save,
  Calendar,
  ShieldCheck,
} from "lucide-react";

export interface ReflectionRecord {
  id: number;
  userId: number;
  lessonId: number;
  skillSlug: string;
  lessonTitle: string;
  actionText: string;
  feelingText: string;
  selfRating: number;
  aiEncouragement: string;
  createdAt: string;
}

interface ProfileAndReflectionsViewProps {
  user: {
    id: number;
    phone: string;
    name: string;
    avatarId: string;
    mainGoal: string;
    weeklyTargetDays: number;
    weeklyCompletedDays: number;
    reminderEnabled: boolean;
    reminderTime: string;
    streakCount: number;
    longestStreak: number;
  };
  reflections: ReflectionRecord[];
  onProfileUpdated: (updatedState: unknown) => void;
  onGoToPractice: () => void;
}

export function ProfileAndReflectionsView({
  user,
  reflections,
  onProfileUpdated,
  onGoToPractice,
}: ProfileAndReflectionsViewProps) {
  const [name, setName] = useState(user.name);
  const [mainGoal, setMainGoal] = useState(user.mainGoal);
  const [avatarId, setAvatarId] = useState(user.avatarId);
  const [weeklyTargetDays, setWeeklyTargetDays] = useState(
    user.weeklyTargetDays
  );
  const [reminderEnabled, setReminderEnabled] = useState(user.reminderEnabled);
  const [reminderTime, setReminderTime] = useState(user.reminderTime);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [testReminderSent, setTestReminderSent] = useState(false);

  const [filterSkill, setFilterSkill] = useState<string>("all");

  const currentAvatar =
    AVATAR_PRESETS.find((a) => a.id === avatarId) || AVATAR_PRESETS[0];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setSaveError("");
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          userId: user.id,
          name,
          mainGoal,
          avatarId,
          weeklyTargetDays,
          reminderEnabled,
          reminderTime,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) { setSaveError(data.error || "ذخیره ناموفق بود"); return; }
      onProfileUpdated(data);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch {
      setSaveError("ارتباط با سرور برقرار نشد");
    } finally {
      setSaving(false);
    }
  };

  const filteredReflections =
    filterSkill === "all"
      ? reflections
      : reflections.filter((r) => r.skillSlug === filterSkill);

  const skillMeta = (slug: string) => {
    if (slug === "communication")
      return {
        label: "ارتباط مؤثر",
        color: "#2563EB",
        bg: "#EFF6FF",
      };
    if (slug === "time-focus")
      return {
        label: "مدیریت زمان و تمرکز",
        color: "#D97736",
        bg: "#FFF7ED",
      };
    return {
      label: "هوش هیجانی پایه",
      color: "#146C54",
      bg: "#ECFDF5",
    };
  };

  return (
    <div className="animate-fade-in space-y-8">
      {/* Top Grid: Profile & Weekly Accountability Settings */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile Card (7 cols) */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-3xl border border-[#18221F]/10 bg-white p-6 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F3EFE6] pb-4">
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${currentAvatar.bgGradient} text-3xl shadow-md`}
              >
                {currentAvatar.symbol}
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#18221F]">
                  {user.name}
                </h2>
                <p className="text-xs text-[#52605B]" dir="ltr">
                  {toPersianDigits(user.phone)} • نماد: {currentAvatar.name}
                </p>
              </div>
            </div>

            {saveError && <p role="alert" className="text-sm text-red-700">{saveError}</p>}
          {savedNotice && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-extrabold text-[#146C54]">
                <CheckCircle2 className="h-4 w-4" />
                <span>تغییرات با موفقیت ذخیره شد</span>
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#18221F]">
                نام و نام خانوادگی
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#18221F]/15 bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-bold text-[#18221F] focus:border-[#146C54] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#18221F]">
                تغییر آواتار پروفایل
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_PRESETS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    title={av.name}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
                      avatarId === av.id
                        ? "border-[#146C54] bg-[#ECFDF5] ring-2 ring-[#146C54]/20"
                        : "border-[#18221F]/10 bg-[#FAF8F5] hover:bg-white"
                    }`}
                  >
                    {av.symbol}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#18221F]">
              هدف اصلی من در رویش
            </label>
            <textarea
              rows={2}
              value={mainGoal}
              onChange={(e) => setMainGoal(e.target.value)}
              className="w-full rounded-xl border border-[#18221F]/15 bg-[#FAF8F5] p-3 text-xs sm:text-sm leading-relaxed text-[#18221F] focus:border-[#146C54] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0F5441] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "در حال ذخیره..." : "ذخیره اطلاعات پروفایل"}</span>
          </button>
        </form>

        {/* Weekly Accountability & Reminders Card (5 cols) */}
        <div className="lg:col-span-5 rounded-3xl border border-[#18221F]/10 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[#F3EFE6] pb-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D97736]/15 text-[#D97736]">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#18221F]">
                مسئولیت‌پذیری و یادآور تمرین
              </h3>
              <p className="text-xs text-[#52605B]">
                تنظیم هدف هفتگی و نوتیفیکیشن یادآوری
              </p>
            </div>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#18221F]">
              <Calendar className="h-4 w-4 text-[#146C54]" />
              <span>هدف تمرین هفتگی شما:</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[2, 3, 4, 5].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setWeeklyTargetDays(days)}
                  className={`min-h-[44px] rounded-xl border text-xs font-extrabold transition ${
                    weeklyTargetDays === days
                      ? "border-[#146C54] bg-[#ECFDF5] text-[#146C54]"
                      : "border-[#18221F]/10 bg-[#FAF8F5] text-[#52605B]"
                  }`}
                >
                  {toPersianDigits(days)} روز
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#18221F]/10 bg-[#FAF8F5] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#18221F]">
                یادآوری پیامکی و مرورگر در صورت غیبت
              </span>
              <button
                type="button"
                onClick={() => setReminderEnabled((prev) => !prev)}
                className={`relative h-7 w-12 rounded-full transition ${
                  reminderEnabled ? "bg-[#146C54]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    reminderEnabled ? "-translate-x-6" : "-translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-[#52605B]">
              <span>ساعت دلخواه یادآوری روزانه:</span>
              <select
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="rounded-lg border border-[#18221F]/15 bg-white px-2.5 py-1 text-xs font-bold text-[#18221F]"
              >
                <option value="18:00">۱۸:۰۰ عصر</option>
                <option value="20:30">۲۰:۳۰ شب</option>
                <option value="22:00">۲۲:۰۰ شب</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setTestReminderSent(true);
                setTimeout(() => setTestReminderSent(false), 4000);
              }}
              className="min-h-[40px] w-full rounded-xl border border-[#D97736]/30 bg-[#FFF7ED] px-3 py-2 text-xs font-bold text-[#9A3412] transition hover:bg-[#FFEDD5]"
            >
              ارسال نوتیفیکیشن آزمایشی همین الان
            </button>

            {testReminderSent && (
              <div className="animate-fade-in rounded-xl bg-[#18221F] p-3 text-xs text-white">
                🔔 <strong>یادآور رویش:</strong> «{user.name} عزیز، ۵ دقیقه
                بازتاب امروزت رو فراموش نکن! استریک{" "}
                {toPersianDigits(user.streakCount)} روزه‌ات منتظر توست 🌱»
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Streak Milestones Showcase (3, 7, 14 Days) */}
      <div className="rounded-3xl border border-[#18221F]/10 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#D97736]" />
            <h3 className="text-base font-extrabold text-[#18221F]">
              نشان‌های استمرار و عادت‌سازی (۳، ۷ و ۱۴ روز)
            </h3>
          </div>
          <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-extrabold text-[#D97736]">
            استریک فعلی شما: {toPersianDigits(user.streakCount)} روز 🔥
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {STREAK_MILESTONES.map((ms) => {
            const unlocked =
              user.streakCount >= ms.days || user.longestStreak >= ms.days;
            return (
              <div
                key={ms.days}
                className={`rounded-2xl border p-4 transition ${
                  unlocked
                    ? "border-[#D97736]/40 bg-gradient-to-b from-[#FFF7ED] to-white shadow-sm"
                    : "border-[#18221F]/10 bg-[#FAF8F5] opacity-75"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white"
                    style={{ backgroundColor: unlocked ? ms.color : "#94A3B8" }}
                  >
                    {ms.badgeText}
                  </span>
                  {unlocked && (
                    <span className="text-xs font-extrabold text-[#146C54]">
                      کسب‌شده ✓
                    </span>
                  )}
                </div>
                <h4 className="mt-2.5 text-sm font-extrabold text-[#18221F]">
                  {ms.title} ({ms.subtitle})
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#52605B]">
                  {ms.message}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reflection History Journal (دفترچه تاریخچه بازتاب‌ها) */}
      <div className="rounded-3xl border border-[#18221F]/10 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3EFE6] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#146C54]/10 text-[#146C54]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#18221F]">
                دفترچه تاریخچه تمرین‌ها و بازتاب‌های من
              </h3>
              <p className="text-xs text-[#52605B]">
                مجموعاً {toPersianDigits(reflections.length)} تمرین عملی ثبت‌شده
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "همه مهارت‌ها" },
              { id: "communication", label: "ارتباط مؤثر" },
              { id: "time-focus", label: "مدیریت زمان" },
              { id: "emotional-intelligence", label: "هوش هیجانی" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterSkill(tab.id)}
                className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  filterSkill === tab.id
                    ? "bg-[#146C54] text-white"
                    : "bg-[#FAF8F5] text-[#52605B] hover:bg-[#F3EFE6]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredReflections.length === 0 ? (
          /* Illustrated Empty State */
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#146C54]/25 bg-[#FAF8F5] px-6 py-12 text-center">
            <svg
              viewBox="0 0 120 100"
              className="mb-4 h-24 w-28 text-[#146C54]"
              fill="none"
            >
              <rect
                x="20"
                y="15"
                width="80"
                height="70"
                rx="12"
                fill="#ECFDF5"
                stroke="#146C54"
                strokeWidth="2"
              />
              <path
                d="M36 38H84M36 52H72M36 66H60"
                stroke="#146C54"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="88" cy="72" r="14" fill="#D97736" />
              <path
                d="M83 72L87 76L94 68"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h4 className="text-base font-extrabold text-[#18221F]">
              هنوز بازتابی در این بخش ثبت نشده است 🌱
            </h4>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#52605B]">
              وقتی اولین تمرین عملی خودت رو انجام بدی و احساست رو یادداشت کنی،
              مسیر رشد واقعی تو اینجا ثبت و ماندگار می‌شه.
            </p>
            <button
              type="button"
              onClick={onGoToPractice}
              className="mt-4 min-h-[44px] rounded-2xl bg-[#146C54] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#0F5441]"
            >
              رفتن به درس و ثبت اولین بازتاب
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReflections.map((ref) => {
              const meta = skillMeta(ref.skillSlug);
              return (
                <div
                  key={ref.id}
                  className="rounded-2xl border border-[#18221F]/8 bg-[#FAF8F5] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-lg px-2.5 py-1 text-xs font-extrabold"
                        style={{
                          backgroundColor: meta.bg,
                          color: meta.color,
                        }}
                      >
                        {meta.label}
                      </span>
                      <h4 className="text-sm font-extrabold text-[#18221F]">
                        {ref.lessonTitle}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-700 border border-amber-200">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      <span>
                        خودارزیابی: {toPersianDigits(ref.selfRating)} از ۵
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-white p-3.5 border border-[#18221F]/5">
                      <span className="block text-[11px] font-extrabold text-[#146C54]">
                        آنچه در عمل انجام دادم:
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-[#18221F]">
                        {ref.actionText}
                      </p>
                    </div>

                    <div className="rounded-xl bg-white p-3.5 border border-[#18221F]/5">
                      <span className="block text-[11px] font-extrabold text-[#D97736]">
                        احساس و دریافت درونی من:
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-[#18221F]">
                        {ref.feelingText}
                      </p>
                    </div>
                  </div>

                  {ref.aiEncouragement && (
                    <div className="flex items-start gap-2 rounded-xl bg-[#ECFDF5]/80 px-3.5 py-2.5 text-xs text-[#065F46]">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#146C54]" />
                      <span>{ref.aiEncouragement}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Priority 7: Why Rooyesh / Trust & Methodology Section */}
      <div className="rounded-3xl border border-[#146C54]/20 bg-gradient-to-br from-[#146C54] to-[#0E4A3A] p-6 sm:p-8 text-white shadow-lg">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#A7F3D0]">
          <ShieldCheck className="h-4 w-4" />
          <span>چرا رویش؟ • متدولوژی علمی تغییر رفتار</span>
        </div>
        <h3 className="mt-2 text-xl font-extrabold">
          چیزی که ما رو از دوره‌های آموزشی معمولی متمایز می‌کنه
        </h3>
        <p className="mt-2 text-xs sm:text-sm leading-relaxed text-emerald-50/90">
          پژوهش‌های روانشناسی یادگیری نشان می‌دهد تماشای صرفِ ویدیو، کمتر از ۱۰٪
          منجر به تغییر رفتار پایدار در محیط کار می‌شود. «رویش» بر اساس چرخه{" "}
          <strong>یادگیری تجربی دیوید کلب (Kolb’s Experiential Learning)</strong>{" "}
          طراحی شده است:
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
            <span className="text-lg font-extrabold text-[#FDE68A]">
              ۰۱. تمرین واقعی
            </span>
            <p className="mt-1 text-xs leading-relaxed text-emerald-50">
              به‌جای ساعت‌ها تئوری، در هر درس یک ماموریت ملموس ۵ تا ۱۵ دقیقه‌ای
              برای اجرا در جلسات، دانشگاه یا روابط روزمره داری.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
            <span className="text-lg font-extrabold text-[#FDE68A]">
              ۰۲. بازتاب مکتوب
            </span>
            <p className="mt-1 text-xs leading-relaxed text-emerald-50">
              نوشتن اینکه «چه کردی» و «چه حسی داشتی»، تجربه گذرا را به
              خودآگاهی عمیق و مسیر عصبی پایدار تبدیل می‌کند.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
            <span className="text-lg font-extrabold text-[#FDE68A]">
              ۰۳. سنجش پیوسته
            </span>
            <p className="mt-1 text-xs leading-relaxed text-emerald-50">
              با نمودار راداری و استریک هفتگی، رشد خودت را نسبت به روز اول به‌صورت
              عددی و شفاف دنبال می‌کنی.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
