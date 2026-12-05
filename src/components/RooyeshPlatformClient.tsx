"use client";

import React, { useState } from "react";
import {
  AVATAR_PRESETS,
  STREAK_MILESTONES,
  toPersianDigits,
  type StreakMilestone,
} from "@/lib/rooyesh-data";
import { SkillRadarChart } from "@/components/SkillRadarChart";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { AssessmentView } from "@/components/AssessmentView";
import {
  LearningPathView,
  type SkillItem,
  type LessonItem,
  type ProgressItem,
} from "@/components/LearningPathView";
import {
  ProfileAndReflectionsView,
  type ReflectionRecord,
} from "@/components/ProfileAndReflectionsView";
import {
  CelebrationModal,
  type CelebrationData,
} from "@/components/CelebrationModal";
import {
  Flame,
  Sparkles,
  Compass,
  BookOpen,
  User,
  Home,
  ArrowLeft,
  Target,
  Clock,
  CheckCircle2,
  Star,
  HeartHandshake,
  ShieldCheck,
  Award,
  Play,
  LogIn,
} from "lucide-react";

interface UserState {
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
  daysSinceLastPractice: number;
  onboardingCompleted: boolean;
  assessmentCompleted: boolean;
  commScore: number;
  timeScore: number;
  eqScore: number;
  initialCommScore: number;
  initialTimeScore: number;
  initialEqScore: number;
  recommendedSkillSlug: string;
}

export interface PlatformFullState {
  user: UserState;
  skills: SkillItem[];
  lessons: LessonItem[];
  progress: ProgressItem[];
  reflections: ReflectionRecord[];
}

interface RooyeshPlatformClientProps {
  initialState: PlatformFullState;
}

export function RooyeshPlatformClient({
  initialState,
}: RooyeshPlatformClientProps) {
  const [platformState, setPlatformState] =
    useState<PlatformFullState>(initialState);

  const [activeTab, setActiveTab] = useState<
    "dashboard" | "paths" | "assessment" | "profile" | "onboarding"
  >("dashboard");

  const [selectedSkillSlug, setSelectedSkillSlug] = useState<
    "communication" | "time-focus" | "emotional-intelligence"
  >(
    (initialState.user.recommendedSkillSlug as
      | "communication"
      | "time-focus"
      | "emotional-intelligence") || "time-focus"
  );

  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);
  const [celebrationData, setCelebrationData] =
    useState<CelebrationData | null>(null);
  const [selectedMilestoneModal, setSelectedMilestoneModal] =
    useState<StreakMilestone | null>(null);
  const [simLoading, setSimLoading] = useState(false);

  const { user, skills, lessons, progress, reflections } = platformState;

  const currentAvatar =
    AVATAR_PRESETS.find((a) => a.id === user.avatarId) || AVATAR_PRESETS[0];

  // Determine "Today's Suggested Lesson" (پیشنهاد امروز)
  const findSuggestedLesson = (): {
    lesson: LessonItem;
    skill: SkillItem;
  } => {
    // Prefer the user's recommendedSkillSlug in_progress lesson
    const recLessons = lessons
      .filter((l) => l.skillSlug === user.recommendedSkillSlug)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    const recInProg = recLessons.find(
      (l) => progress.find((p) => p.lessonId === l.id)?.status === "in_progress"
    );
    if (recInProg) {
      const sk =
        skills.find((s) => s.slug === recInProg.skillSlug) || skills[0];
      return { lesson: recInProg, skill: sk };
    }

    // Otherwise any in_progress lesson
    const anyInProg = lessons.find(
      (l) => progress.find((p) => p.lessonId === l.id)?.status === "in_progress"
    );
    const fallbackLesson = anyInProg || lessons[0];
    const fallbackSkill =
      skills.find((s) => s.slug === fallbackLesson.skillSlug) || skills[0];
    return { lesson: fallbackLesson, skill: fallbackSkill };
  };

  const { lesson: todayLesson, skill: todaySkill } = findSuggestedLesson();

  const handleOpenLesson = (
    skillSlug: "communication" | "time-focus" | "emotional-intelligence",
    lessonId?: number
  ) => {
    setSelectedSkillSlug(skillSlug);
    if (lessonId) setSelectedLessonId(lessonId);
    setActiveTab("paths");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSimulateState = async (patch: {
    streakCount?: number;
    daysSinceLastPractice?: number;
    weeklyCompletedDays?: number;
  }) => {
    setSimLoading(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          userId: user.id,
          ...patch,
        }),
      });
      const data = await res.json();
      if (data?.user) {
        setPlatformState(data);
        if (patch.streakCount && [3, 7, 14].includes(patch.streakCount)) {
          const ms = STREAK_MILESTONES.find(
            (m) => m.days === patch.streakCount
          );
          if (ms) setSelectedMilestoneModal(ms);
        }
      }
    } catch (err) {
      console.error("Failed to simulate state:", err);
    } finally {
      setSimLoading(false);
    }
  };

  const weeklyPct = Math.min(
    100,
    Math.round(
      (user.weeklyCompletedDays / Math.max(1, user.weeklyTargetDays)) * 100
    )
  );

  const weekDaysFa = [
    { short: "ش", name: "شنبه", done: user.weeklyCompletedDays >= 1 },
    { short: "ی", name: "یکشنبه", done: user.weeklyCompletedDays >= 2 },
    { short: "د", name: "دوشنبه", done: user.weeklyCompletedDays >= 3 },
    { short: "س", name: "سه‌شنبه", done: user.weeklyCompletedDays >= 4 },
    { short: "چ", name: "چهارشنبه", done: user.weeklyCompletedDays >= 5 },
    { short: "پ", name: "پنجشنبه", done: user.weeklyCompletedDays >= 6 },
    { short: "ج", name: "جمعه", done: user.weeklyCompletedDays >= 7 },
  ];

  // If user is in the Onboarding flow
  if (activeTab === "onboarding") {
    return (
      <div className="min-h-screen bg-[#FAF8F5] pb-16">
        <OnboardingWizard
          initialPhone={user.phone}
          initialName={user.name}
          initialGoal={user.mainGoal}
          initialAvatarId={user.avatarId}
          startAtStep="phone"
          onCancel={() => setActiveTab("dashboard")}
          onCompletedToAssessment={(updated: unknown) => {
            const st = updated as PlatformFullState;
            if (st?.user) {
              setPlatformState(st);
            }
            // Priority 1 requirement: At the end of onboarding, user goes directly into Assessment!
            setActiveTab("assessment");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24 lg:pb-12">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-[#18221F]/8 bg-[#FAF8F5]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-3 sm:px-6">
          {/* Brand + User Identity */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className="flex items-center gap-2.5 text-right"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#146C54] text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-base sm:text-lg font-extrabold text-[#18221F]">
                    رویش
                  </span>
                  <span className="hidden rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-extrabold text-[#146C54] sm:inline-block">
                    نسخه حرفه‌ای
                  </span>
                </div>
                <p className="text-[11px] text-[#52605B]">
                  تمرین و بازتاب مهارت‌های نرم
                </p>
              </div>
            </button>
          </div>

          {/* Desktop Navigation Pills */}
          <nav className="hidden items-center gap-1.5 rounded-2xl border border-[#18221F]/8 bg-white p-1.5 shadow-xs lg:flex">
            {[
              { id: "dashboard", label: "داشبورد پیشرفت", icon: Home },
              { id: "paths", label: "مسیرهای یادگیری و تمرین", icon: BookOpen },
              { id: "assessment", label: "آزمون سطح‌سنجی", icon: Compass },
              {
                id: "profile",
                label: "پروفایل و دفترچه بازتاب",
                icon: User,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setActiveTab(
                      item.id as
                        | "dashboard"
                        | "paths"
                        | "assessment"
                        | "profile"
                    )
                  }
                  className={`flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                    active
                      ? "bg-[#146C54] text-white shadow-sm"
                      : "text-[#52605B] hover:bg-[#FAF8F5] hover:text-[#18221F]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Side: Streak Pill & Profile Avatar */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("onboarding")}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#146C54]/25 bg-[#ECFDF5] px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-extrabold text-[#146C54] transition hover:bg-[#D1FAE5]"
              title="مشاهده فلو ورود با OTP و آنبوردینگ ۴ مرحله‌ای"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>تجربه ورود / آنبوردینگ</span>
            </button>

            <div className="flex items-center gap-1 rounded-xl border border-[#D97736]/30 bg-[#FFF7ED] px-2.5 py-1.5 text-xs font-extrabold text-[#D97736]">
              <Flame className="h-4 w-4 fill-[#D97736] animate-flame" />
              <span>{toPersianDigits(user.streakCount)}</span>
              <span className="hidden sm:inline">روز</span>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${currentAvatar.bgGradient} text-lg shadow-xs`}
              title={user.name}
            >
              {currentAvatar.symbol}
            </button>
          </div>
        </div>

        {/* Interactive Demo Scenario Switcher Strip (for instant testing of Onboarding, Streak 3/7/14, and Compassionate Absence Banner) */}
        <div className="border-t border-[#18221F]/5 bg-[#F3EFE6]/80 px-3.5 py-2">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-[#52605B]">
              ⚡ پنل تست سریع وضعیت‌های انگیزشی و تجربه کاربری:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={simLoading}
                onClick={() => setActiveTab("onboarding")}
                className="rounded-lg border border-[#146C54]/30 bg-white px-2.5 py-1 font-bold text-[#146C54] hover:bg-[#ECFDF5]"
              >
                ۱. فلو ورود OTP + آنبوردینگ
              </button>
              <button
                type="button"
                disabled={simLoading}
                onClick={() =>
                  handleSimulateState({
                    streakCount: 3,
                    daysSinceLastPractice: 0,
                    weeklyCompletedDays: 3,
                  })
                }
                className={`rounded-lg border px-2.5 py-1 font-bold transition ${
                  user.streakCount === 3 && user.daysSinceLastPractice === 0
                    ? "border-[#D97736] bg-[#D97736] text-white"
                    : "border-[#18221F]/10 bg-white text-[#18221F] hover:bg-[#FFF7ED]"
                }`}
              >
                🔥 استریک ۳ روزه
              </button>
              <button
                type="button"
                disabled={simLoading}
                onClick={() =>
                  handleSimulateState({
                    streakCount: 7,
                    daysSinceLastPractice: 0,
                    weeklyCompletedDays: 4,
                  })
                }
                className={`rounded-lg border px-2.5 py-1 font-bold transition ${
                  user.streakCount === 7 && user.daysSinceLastPractice === 0
                    ? "border-[#D97736] bg-[#D97736] text-white"
                    : "border-[#18221F]/10 bg-white text-[#18221F] hover:bg-[#FFF7ED]"
                }`}
              >
                🔥🔥 استریک ۷ روزه
              </button>
              <button
                type="button"
                disabled={simLoading}
                onClick={() =>
                  handleSimulateState({
                    streakCount: 14,
                    daysSinceLastPractice: 0,
                    weeklyCompletedDays: 5,
                  })
                }
                className={`rounded-lg border px-2.5 py-1 font-bold transition ${
                  user.streakCount === 14 && user.daysSinceLastPractice === 0
                    ? "border-[#D97736] bg-[#D97736] text-white"
                    : "border-[#18221F]/10 bg-white text-[#18221F] hover:bg-[#FFF7ED]"
                }`}
              >
                👑 استریک ۱۴ روزه
              </button>
              <button
                type="button"
                disabled={simLoading}
                onClick={() =>
                  handleSimulateState({
                    daysSinceLastPractice:
                      user.daysSinceLastPractice >= 3 ? 0 : 4,
                  })
                }
                className={`rounded-lg border px-2.5 py-1 font-bold transition ${
                  user.daysSinceLastPractice >= 3
                    ? "border-[#146C54] bg-[#146C54] text-white"
                    : "border-[#18221F]/10 bg-white text-[#18221F] hover:bg-[#ECFDF5]"
                }`}
              >
                🌱 شبیه‌سازی غیبت ۴ روزه (پیام دلسوزانه)
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6">
        {/* ================= TAB 1: DASHBOARD ================= */}
        {activeTab === "dashboard" && (
          <div className="animate-fade-in space-y-6">
            {/* PRIORITY 3: COMPASSIONATE ABSENCE BANNER (Shown when daysSinceLastPractice >= 3) */}
            {user.daysSinceLastPractice >= 3 && (
              <div className="animate-scale-pop rounded-3xl border-2 border-[#D97736]/40 bg-gradient-to-l from-[#FFF7ED] via-[#FAF8F5] to-[#ECFDF5] p-5 sm:p-6 shadow-md">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D97736]/15 text-2xl">
                      🌱
                    </div>
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D97736]/15 px-3 py-0.5 text-xs font-extrabold text-[#9A3412]">
                        <HeartHandshake className="h-3.5 w-3.5" />
                        <span>
                          {toPersianDigits(user.daysSinceLastPractice)} روز از آخرین
                          تمرینت گذشته • بازگشت آرام و بدون سرزنش
                        </span>
                      </div>
                      <h2 className="text-base sm:text-lg font-extrabold text-[#18221F]">
                        دلتنگت بودیم {user.name} عزیز! وقفه‌ها بخشی طبیعی از مسیر
                        رشد هستن.
                      </h2>
                      <p className="text-xs sm:text-sm leading-relaxed text-[#52605B]">
                        هیچ اشکالی نداره که چند روز سرت شلوغ بوده. در «رویش» مهم
                        نیست چند بار وقفه می‌افته؛ مهم اینه که امروز فقط با ۵ دقیقه
                        تمرین و ثبت یک بازتاب کوتاه دوباره به مسیر خودت برگردی.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      handleSimulateState({ daysSinceLastPractice: 0 });
                      handleOpenLesson(
                        todayLesson.skillSlug as
                          | "communication"
                          | "time-focus"
                          | "emotional-intelligence",
                        todayLesson.id
                      );
                    }}
                    className="flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md transition hover:bg-[#0F5441]"
                  >
                    <span>بازگشت آرام با یک تمرین کوتاه</span>
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Personal Welcome & Personal Goal Pill */}
            <div className="flex flex-col justify-between gap-3 rounded-3xl border border-[#18221F]/8 bg-white p-5 sm:flex-row sm:items-center shadow-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-lg sm:text-xl font-extrabold text-[#18221F]">
                    سلام {user.name} عزیز، روزت پر از رویش 🌱
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#52605B]">
                  <strong className="font-bold text-[#146C54]">
                    هدف اصلی تو:
                  </strong>{" "}
                  «{user.mainGoal}»
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#18221F]/12 bg-[#FAF8F5] px-3.5 py-2 text-xs font-bold text-[#52605B] hover:bg-[#F3EFE6] hover:text-[#18221F]"
              >
                <Target className="h-3.5 w-3.5 text-[#146C54]" />
                <span>ویرایش هدف شخصی</span>
              </button>
            </div>

            {/* TOP HERO GRID: PRIORITY 3 "پیشنهاد امروز" (7 cols) + PRIORITY 2 & 3 "پیشرفت این هفته و استریک" (5 cols) */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* HERO CARD: پیشنهاد امروز (Today's Suggested Lesson) */}
              <div className="lg:col-span-7 relative overflow-hidden rounded-3xl border-2 border-[#146C54] bg-gradient-to-br from-[#146C54] via-[#115B46] to-[#0B3B2D] p-6 sm:p-8 text-white shadow-[0_20px_50px_-15px_rgba(20,108,84,0.35)] flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D97736] px-3.5 py-1 text-xs font-extrabold text-white shadow-sm">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>پیشنهاد ویژه امروز برای شما</span>
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#A7F3D0]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>
                        {toPersianDigits(todayLesson.durationMinutes)} دقیقه یادگیری
                        + تمرین عملی
                      </span>
                    </span>
                  </div>

                  <div>
                    <span className="text-xs font-bold text-[#A7F3D0]">
                      مسیر {todaySkill?.title} • درس{" "}
                      {toPersianDigits(todayLesson.orderIndex)} از ۵
                    </span>
                    <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold leading-snug">
                      {todayLesson.title}
                    </h2>
                    <p className="mt-2 text-xs sm:text-sm leading-relaxed text-emerald-50/90">
                      {todayLesson.subtitle}
                    </p>
                  </div>

                  {/* Mini Preview of Today's Practical Exercise */}
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
                    <span className="block text-[11px] font-extrabold text-[#FDE68A]">
                      🎯 ماموریت عملی این درس:
                    </span>
                    <p className="mt-1 text-xs sm:text-sm font-bold text-white">
                      {todayLesson.exerciseTitle}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-emerald-100/85">
                      {todayLesson.exerciseScenario}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenLesson(
                        todayLesson.skillSlug as
                          | "communication"
                          | "time-focus"
                          | "emotional-intelligence",
                        todayLesson.id
                      )
                    }
                    className="flex min-h-[52px] flex-1 items-center justify-center gap-2.5 rounded-2xl bg-[#D97736] px-6 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-lg shadow-black/20 transition hover:bg-[#C26225] active:scale-[0.99]"
                  >
                    <Play className="h-5 w-5 fill-white" />
                    <span>شروع تمرین امروز و ثبت بازتاب</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("paths")}
                    className="min-h-[52px] rounded-2xl border border-white/25 bg-white/10 px-5 py-3 text-xs font-extrabold text-white transition hover:bg-white/20"
                  >
                    مشاهده همه درس‌ها
                  </button>
                </div>
              </div>

              {/* WEEKLY PROGRESS & WARM STREAK CARD (پیشرفت این هفته و استریک) */}
              <div className="lg:col-span-5 rounded-3xl border-2 border-[#D97736]/30 bg-gradient-to-b from-[#FFF7ED] via-white to-white p-6 shadow-sm flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  {/* Top Streak Header */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#D97736] to-[#B45309] text-white shadow-md shadow-[#D97736]/25">
                        <Flame className="h-8 w-8 fill-amber-200 animate-flame" />
                      </div>
                      <div>
                        <span className="text-xs font-extrabold text-[#9A3412]">
                          شعله استمرار شما
                        </span>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-2xl sm:text-3xl font-black text-[#18221F]">
                            {toPersianDigits(user.streakCount)} روز
                          </span>
                          <span className="text-xs font-bold text-[#D97736]">
                            تمرین متوالی 🔥
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-left">
                      <span className="block text-[11px] text-[#52605B]">
                        رکورد شما
                      </span>
                      <span className="text-sm font-extrabold text-[#18221F]">
                        {toPersianDigits(user.longestStreak)} روز
                      </span>
                    </div>
                  </div>

                  {/* Highlighted "پیشرفت این هفته" Box */}
                  <div className="rounded-2xl border border-[#D97736]/20 bg-white p-4 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-extrabold text-[#18221F]">
                        📊 پیشرفت این هفته شما
                      </span>
                      <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-extrabold text-[#146C54]">
                        {toPersianDigits(user.weeklyCompletedDays)} از{" "}
                        {toPersianDigits(user.weeklyTargetDays)} روز هدف
                      </span>
                    </div>

                    {/* Beautiful Progress Bar */}
                    <div className="h-3 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-[#D97736] to-[#146C54] transition-all duration-500"
                        style={{ width: `${weeklyPct}%` }}
                      />
                    </div>

                    {/* 7 Days of Week Bubbles */}
                    <div className="grid grid-cols-7 gap-1.5 pt-1 text-center">
                      {weekDaysFa.map((d, i) => (
                        <div key={i} className="flex flex-col items-center gap-1">
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-extrabold transition ${
                              d.done
                                ? "bg-[#146C54] text-white shadow-xs"
                                : "bg-[#FAF8F5] text-[#52605B] border border-[#18221F]/10"
                            }`}
                          >
                            {d.done ? "✓" : d.short}
                          </div>
                          <span className="text-[10px] text-[#52605B]">
                            {d.short}
                          </span>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs leading-relaxed text-[#52605B] pt-1">
                      {user.weeklyCompletedDays >= user.weeklyTargetDays
                        ? "🎉 فوق‌العاده! به هدف تمرین این هفته‌ت رسیدی. هر تمرین اضافه یک گام طلاییه!"
                        : `💪 فقط ${toPersianDigits(
                            Math.max(
                              1,
                              user.weeklyTargetDays - user.weeklyCompletedDays
                            )
                          )} روز دیگه تا تکمیل هدف این هفته فاصله داری. همین امروز انجامش بده!`}
                    </p>
                  </div>
                </div>

                {/* Streak Milestone Badges Row (3, 7, 14 Days) */}
                <div className="space-y-2">
                  <span className="block text-[11px] font-extrabold text-[#52605B]">
                    نشان‌های نقاط عطف استریک (برای مشاهده پیام کلیک کنید):
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {STREAK_MILESTONES.map((ms) => {
                      const earned = user.streakCount >= ms.days;
                      return (
                        <button
                          key={ms.days}
                          type="button"
                          onClick={() => setSelectedMilestoneModal(ms)}
                          className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                            earned
                              ? "border-[#D97736] bg-[#FFF7ED] shadow-2xs"
                              : "border-[#18221F]/10 bg-[#FAF8F5] opacity-75 hover:opacity-100"
                          }`}
                        >
                          <span className="text-sm">
                            {ms.days === 3
                              ? "🌱"
                              : ms.days === 7
                                ? "🔥"
                                : "👑"}
                          </span>
                          <span className="mt-1 text-[11px] font-extrabold text-[#18221F]">
                            {ms.title}
                          </span>
                          <span className="text-[10px] font-bold text-[#D97736]">
                            {toPersianDigits(ms.days)} روزه
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* MIDDLE SECTION: LARGE SKILL RADAR (5 cols) + 3 SKILL TRACK CARDS (7 cols) */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Large Readable Skill Radar Chart */}
              <div className="lg:col-span-5 rounded-3xl border border-[#18221F]/10 bg-white p-6 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3.5">
                  <div>
                    <h3 className="text-base font-extrabold text-[#18221F]">
                      رادار سطح مهارت‌های شما
                    </h3>
                    <p className="text-xs text-[#52605B]">
                      مقایسه امتیاز فعلی با آزمون اولیه
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("assessment")}
                    className="rounded-xl bg-[#FAF8F5] px-3 py-1.5 text-xs font-bold text-[#146C54] hover:bg-[#ECFDF5]"
                  >
                    آزمون مجدد
                  </button>
                </div>

                <div className="my-4">
                  <SkillRadarChart
                    commScore={user.commScore}
                    timeScore={user.timeScore}
                    eqScore={user.eqScore}
                    initialCommScore={user.initialCommScore}
                    initialTimeScore={user.initialTimeScore}
                    initialEqScore={user.initialEqScore}
                    onSelectSkill={(slug) => handleOpenLesson(slug)}
                  />
                </div>

                <div className="rounded-2xl bg-[#FAF8F5] p-3.5 text-xs leading-relaxed text-[#52605B]">
                  💡 <strong className="text-[#18221F]">نکته مربی:</strong> با
                  تکمیل هر تمرین عملی و ثبت بازتاب در هر مهارت، امتیاز راداری شما
                  به‌صورت واقعی بین ۴ تا ۶ واحد افزایش می‌یابد.
                </div>
              </div>

              {/* 3 Skill Paths Overview & Progress Cards */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#18221F]">
                    مسیرهای یادگیری تمرینی (۳ مهارت نسخه اول)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("paths")}
                    className="text-xs font-extrabold text-[#146C54] hover:underline"
                  >
                    مشاهده کامل همه درس‌ها ←
                  </button>
                </div>

                {skills.map((skill) => {
                  const sLessons = lessons
                    .filter((l) => l.skillSlug === skill.slug)
                    .sort((a, b) => a.orderIndex - b.orderIndex);
                  const completedCount = sLessons.filter(
                    (l) =>
                      progress.find((p) => p.lessonId === l.id)?.status ===
                      "completed"
                  ).length;
                  const pct = sLessons.length
                    ? Math.round((completedCount / sLessons.length) * 100)
                    : 0;

                  const currentLesson =
                    sLessons.find(
                      (l) =>
                        progress.find((p) => p.lessonId === l.id)?.status ===
                        "in_progress"
                    ) || sLessons[0];

                  const score =
                    skill.slug === "communication"
                      ? user.commScore
                      : skill.slug === "time-focus"
                        ? user.timeScore
                        : user.eqScore;

                  const initialScore =
                    skill.slug === "communication"
                      ? user.initialCommScore
                      : skill.slug === "time-focus"
                        ? user.initialTimeScore
                        : user.initialEqScore;

                  const delta = Math.max(0, score - initialScore);

                  return (
                    <div
                      key={skill.slug}
                      className="rounded-3xl border border-[#18221F]/10 bg-white p-5 shadow-xs transition hover:border-[#146C54]/30 hover:shadow-md"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="rounded-xl px-3 py-1 text-xs font-extrabold"
                              style={{
                                backgroundColor: skill.badgeBg,
                                color: skill.color,
                              }}
                            >
                              {skill.title}
                            </span>

                            <span className="text-xs font-extrabold text-[#18221F]">
                              امتیاز فعلی: {toPersianDigits(score)} از ۱۰۰
                            </span>

                            {delta > 0 && (
                              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-extrabold text-[#146C54]">
                                +{toPersianDigits(delta)} رشد
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-[#52605B]">
                            {skill.subtitle}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleOpenLesson(
                              skill.slug as
                                | "communication"
                                | "time-focus"
                                | "emotional-intelligence",
                              currentLesson?.id
                            )
                          }
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#146C54] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#0F5441]"
                        >
                          <span>ادامه مسیر</span>
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#52605B]">
                          <span>
                            پیشرفت مسیر: {toPersianDigits(completedCount)} از{" "}
                            {toPersianDigits(sLessons.length)} درس تکمیل شده
                          </span>
                          <span style={{ color: skill.color }}>
                            {toPersianDigits(pct)}٪
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: skill.color,
                            }}
                          />
                        </div>
                      </div>

                      {/* Next Lesson Pill */}
                      {currentLesson && (
                        <div className="mt-3 flex items-center justify-between rounded-xl bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#52605B]">
                          <span className="truncate">
                            <strong className="text-[#18221F]">
                              درس فعلی:{" "}
                            </strong>
                            {currentLesson.title}
                          </span>
                          <span className="shrink-0 font-bold text-[#146C54]">
                            {toPersianDigits(currentLesson.durationMinutes)} دقیقه
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RECENT REFLECTIONS & ACTIVITY FEED */}
            <div className="rounded-3xl border border-[#18221F]/10 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-[#146C54]" />
                  <h3 className="text-base font-extrabold text-[#18221F]">
                    آخرین بازتاب‌ها و فعالیت‌های عملی شما
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("profile")}
                  className="text-xs font-extrabold text-[#146C54] hover:underline"
                >
                  مشاهده تمام {toPersianDigits(reflections.length)} بازتاب ←
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {reflections.slice(0, 2).map((ref) => (
                  <div
                    key={ref.id}
                    className="rounded-2xl border border-[#18221F]/8 bg-[#FAF8F5] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#18221F]">
                        {ref.lessonTitle}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 border border-amber-200">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        <span>{toPersianDigits(ref.selfRating)} از ۵</span>
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#52605B]">
                      <strong className="text-[#18221F]">اقدام من: </strong>
                      {ref.actionText}
                    </p>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#146C54]">
                      <strong className="text-[#18221F]">حس من: </strong>
                      {ref.feelingText}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* PRIORITY 7: WHY ROOYESH SECTION ON MAIN DASHBOARD */}
            <div className="rounded-3xl border border-[#146C54]/20 bg-[#F3EFE6] p-6 sm:p-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#146C54]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>چرا رویش؟ • تفاوتی که واقعاً حس می‌کنی</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-[#18221F]">
                    ما پلتفرم تماشای ویدیو نیستیم؛ اینجا باشگاه تمرین مهارت‌های نرمه
                  </h3>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-white p-4 border border-[#18221F]/6">
                  <span className="inline-block rounded-lg bg-[#ECFDF5] px-2.5 py-1 text-xs font-extrabold text-[#146C54]">
                    ۱. تمرین در دنیای واقعی
                  </span>
                  <p className="mt-2 text-xs leading-relaxed text-[#52605B]">
                    هر درس یک ماموریت عملی مشخص برای اجرا در محیط کار، دانشگاه یا
                    گفتگوهای روزمره شما دارد.
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 border border-[#18221F]/6">
                  <span className="inline-block rounded-lg bg-[#FFF7ED] px-2.5 py-1 text-xs font-extrabold text-[#D97736]">
                    ۲. ثبت بازتاب و خودآگاهی
                  </span>
                  <p className="mt-2 text-xs leading-relaxed text-[#52605B]">
                    نوشتنِ تجربه و احساس بعد از هر تمرین، آموخته‌ها را در حافظه
                    بلندمدت و رفتار روزمره تثبیت می‌کند.
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 border border-[#18221F]/6">
                  <span className="inline-block rounded-lg bg-[#EFF6FF] px-2.5 py-1 text-xs font-extrabold text-[#2563EB]">
                    ۳. پیگیری شفاف پیشرفت
                  </span>
                  <p className="mt-2 text-xs leading-relaxed text-[#52605B]">
                    رشد امتیازات هر مهارت در نمودار راداری و حفظ استریک هفتگی،
                    انگیزه درونی شما را زنده نگه می‌دارد.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: LEARNING PATHS & LESSON STUDIO ================= */}
        {activeTab === "paths" && (
          <LearningPathView
            userId={user.id}
            skills={skills}
            lessons={lessons}
            progress={progress}
            selectedSkillSlug={selectedSkillSlug}
            selectedLessonId={selectedLessonId}
            onSelectSkill={(slug) => {
              setSelectedSkillSlug(slug);
              setSelectedLessonId(null);
            }}
            onReflectionSubmitted={(payload: unknown) => {
              const data = payload as PlatformFullState & {
                celebration?: CelebrationData;
              };
              if (data?.user) {
                setPlatformState(data);
              }
              if (data?.celebration) {
                setCelebrationData(data.celebration);
              }
            }}
          />
        )}

        {/* ================= TAB 3: INITIAL ASSESSMENT & RADAR ================= */}
        {activeTab === "assessment" && (
          <AssessmentView
            userId={user.id}
            currentCommScore={user.commScore}
            currentTimeScore={user.timeScore}
            currentEqScore={user.eqScore}
            onAssessmentSaved={(updatedState, recSlug) => {
              const st = updatedState as PlatformFullState;
              if (st?.user) {
                setPlatformState(st);
              }
              setSelectedSkillSlug(recSlug);
            }}
            onStartRecommendedPath={(recSlug) => {
              handleOpenLesson(recSlug);
            }}
          />
        )}

        {/* ================= TAB 4: PROFILE, REMINDERS & REFLECTIONS ================= */}
        {activeTab === "profile" && (
          <ProfileAndReflectionsView
            user={user}
            reflections={reflections}
            onProfileUpdated={(updatedState) => {
              const st = updatedState as PlatformFullState;
              if (st?.user) {
                setPlatformState(st);
              }
            }}
            onGoToPractice={() => setActiveTab("paths")}
          />
        )}
      </main>

      {/* PRIORITY 5: FIXED TRANSLUCENT MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        className="fixed bottom-0 right-0 left-0 z-40 border-t border-[#18221F]/10 bg-white/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
        aria-label="ناوبری پایین موبایل"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {[
            { id: "dashboard", label: "داشبورد", icon: Home },
            { id: "paths", label: "مسیر و تمرین", icon: BookOpen },
            { id: "assessment", label: "آزمون رادار", icon: Compass },
            { id: "profile", label: "پروفایل", icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(
                    item.id as
                      | "dashboard"
                      | "paths"
                      | "assessment"
                      | "profile"
                  );
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex min-h-[48px] flex-col items-center justify-center rounded-2xl py-1 transition ${
                  active
                    ? "bg-[#ECFDF5] font-extrabold text-[#146C54]"
                    : "font-medium text-[#52605B]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-0.5 text-[11px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* CELEBRATION MODAL AFTER COMPLETING A REFLECTION */}
      <CelebrationModal
        data={celebrationData}
        onClose={() => setCelebrationData(null)}
        onGoToDashboard={() => {
          setCelebrationData(null);
          setActiveTab("dashboard");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      {/* STREAK MILESTONE DETAIL MODAL (3, 7, 14 Days) */}
      {selectedMilestoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18221F]/60 p-4 backdrop-blur-xs">
          <div className="animate-scale-pop w-full max-w-md rounded-3xl border border-[#D97736]/30 bg-white p-6 text-center shadow-2xl space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF7ED] text-3xl shadow-xs">
              <Award className="h-9 w-9 text-[#D97736]" />
            </div>
            <span className="inline-block rounded-full bg-[#FFF7ED] px-3.5 py-1 text-xs font-extrabold text-[#D97736]">
              {selectedMilestoneModal.badgeText}
            </span>
            <h3 className="text-xl font-extrabold text-[#18221F]">
              نشان «{selectedMilestoneModal.title}» ({selectedMilestoneModal.subtitle})
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed text-[#52605B]">
              {selectedMilestoneModal.message}
            </p>
            <button
              type="button"
              onClick={() => setSelectedMilestoneModal(null)}
              className="min-h-[46px] w-full rounded-2xl bg-[#146C54] px-5 py-2.5 text-xs font-extrabold text-white"
            >
              متوجه شدم، ادامه مسیر رشد 🌱
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
