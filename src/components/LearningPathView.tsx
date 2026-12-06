"use client";

import React, { useState, useEffect } from "react";
import { toPersianDigits } from "@/lib/rooyesh-data";
import type { VideoChapter } from "@/db/schema";
import {
  CheckCircle2,
  Lock,
  PlayCircle,
  PauseCircle,
  Sparkles,
  BookOpen,
  Target,
  PenTool,
  Star,
  Clock,
  ChevronLeft,
  Lightbulb,
  CheckSquare,
  Square,
  Flame,
  Wand2,
} from "lucide-react";

export interface SkillItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  color: string;
  badgeBg: string;
  iconName: string;
  orderIndex: number;
}

export interface LessonItem {
  id: number;
  skillSlug: string;
  orderIndex: number;
  title: string;
  subtitle: string;
  durationMinutes: number;
  videoSummary: string;
  videoChapters: VideoChapter[];
  keyTakeaways: string[];
  exerciseTitle: string;
  exerciseScenario: string;
  exerciseSteps: string[];
  reflectionPromptWhat: string;
  reflectionPromptFeel: string;
}

export interface ProgressItem {
  id: number;
  userId: number;
  lessonId: number;
  skillSlug: string;
  status: string; // 'completed' | 'in_progress' | 'locked'
  lastSelfRating: number | null;
  completedAt: string | null;
}

interface LearningPathViewProps {
  userId: number;
  skills: SkillItem[];
  lessons: LessonItem[];
  progress: ProgressItem[];
  selectedSkillSlug: "communication" | "time-focus" | "emotional-intelligence";
  selectedLessonId?: number | null;
  onSelectSkill: (
    slug: "communication" | "time-focus" | "emotional-intelligence"
  ) => void;
  onReflectionSubmitted: (responsePayload: unknown) => void;
}

const SAMPLE_REFLECTION_TEMPLATES: Record<
  string,
  { action: string; feeling: string }
> = {
  communication: {
    action:
      "امروز در گفتگوی کاری با هم‌تیمی‌ام، به‌جای اینکه وسط حرفش بپرم، ۳ ثانیه مکث کردم و گفتم: «اگر درست متوجه شده باشم، دغدغه اصلی تو زمان‌بندی تحویل نسخه اوله.» و بعد پیشنهاد خودم رو در قالب ساختار ۴ جمله‌ای مطرح کردم.",
    feeling:
      "اولش کمی وسوسه شدم سریع جواب بدم، اما وقتی مکث کردم دیدم چقدر لحن مکالمه آروم‌تر و محترمانه‌تر شد و خودم هم تپش قلب نداشتم.",
  },
  "time-focus": {
    action:
      "برای انجام مهم‌ترین کار امروزم، گوشی رو گذاشتم تو اتاق دیگه و یک برگه سفید «پارکینگ ذهن» گذاشتم کنار دستم. ۴۵ دقیقه فقط روی یک تسک کار کردم و ۳ فکر مزاحم رو روی کاغذ یادداشت کردم.",
    feeling:
      "در ۱۰ دقیقه اول ذهنم بهانه می‌گرفت، اما بعدش وارد تمرکز عمیق شدم و کاری که از اول هفته مونده بود رو کامل بستم. حس رهایی و رضایت عالی بود!",
  },
  "emotional-intelligence": {
    action:
      "وقتی پیام انتقادی در گروه کاری اومد، به‌جای تایپ کردن فوری جواب تدافعی، ۶ ثانیه نفس عمیق کشیدم و نام حسم رو تشخیص دادم («نگرانی از قضاوت شدن»). بعد یک پاسخ شفاف و منطقی فرستادم.",
    feeling:
      "اینکه تونستم بین محرک و واکنشم فاصله بندازم، حس بلوغ حرفه‌ای و تسلط فوق‌العاده‌ای بهم داد.",
  },
};

export function LearningPathView({
  userId,
  skills,
  lessons,
  progress,
  selectedSkillSlug,
  selectedLessonId,
  onSelectSkill,
  onReflectionSubmitted,
}: LearningPathViewProps) {
  const currentSkill =
    skills.find((s) => s.slug === selectedSkillSlug) || skills[0];

  const skillLessons = lessons
    .filter((l) => l.skillSlug === selectedSkillSlug)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const getLessonStatus = (lessonId: number): ProgressItem | undefined =>
    progress.find((p) => p.lessonId === lessonId);

  // Pick active lesson
  const [activeLessonId, setActiveLessonId] = useState<number>(() => {
    if (selectedLessonId) return selectedLessonId;
    const inProg = skillLessons.find(
      (l) => getLessonStatus(l.id)?.status === "in_progress"
    );
    return inProg?.id || skillLessons[0]?.id || 1;
  });

  useEffect(() => {
    if (selectedLessonId) {
      setActiveLessonId(selectedLessonId);
      return;
    }
    const inProg = skillLessons.find(
      (l) => getLessonStatus(l.id)?.status === "in_progress"
    );
    if (inProg) {
      setActiveLessonId(inProg.id);
    } else if (skillLessons[0]) {
      setActiveLessonId(skillLessons[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSkillSlug, selectedLessonId]);

  const activeLesson =
    skillLessons.find((l) => l.id === activeLessonId) || skillLessons[0];
  const activeProgress = activeLesson
    ? getLessonStatus(activeLesson.id)
    : undefined;

  // Video simulation state
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  // Exercise steps checklist state
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  // Reflection form state
  const [actionText, setActionText] = useState("");
  const [feelingText, setFeelingText] = useState("");
  const [selfRating, setSelfRating] = useState<number>(4);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setIsPlayingVideo(false);
    setActiveChapterIdx(0);
    setCheckedSteps({});
    setActionText("");
    setFeelingText("");
    setSelfRating(4);
    setErrorMsg("");
  }, [activeLessonId]);

  const handleToggleStep = (idx: number) => {
    setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleFillSampleReflection = () => {
    const tpl =
      SAMPLE_REFLECTION_TEMPLATES[selectedSkillSlug] ||
      SAMPLE_REFLECTION_TEMPLATES.communication;
    setActionText(tpl.action);
    setFeelingText(tpl.feeling);
    setErrorMsg("");
  };

  const handleSubmitReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson || submitting) return;

    if (actionText.trim().length < 10 || feelingText.trim().length < 8) {
      setErrorMsg(
        "لطفاً در هر دو کادر حداقل یک جمله کوتاه بنویسید (یا از دکمه «درج الگوی نمونه» برای تست سریع استفاده کنید)."
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/reflections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          lessonId: activeLesson.id,
          actionText,
          feelingText,
          selfRating,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "خطا در ثبت بازتاب");
      } else {
        setActionText("");
        setFeelingText("");
        onReflectionSubmitted(data);
      }
    } catch {
      setErrorMsg("خطا در برقراری ارتباط با سرور");
    } finally {
      setSubmitting(false);
    }
  };

  const completedInSkill = skillLessons.filter(
    (l) => getLessonStatus(l.id)?.status === "completed"
  ).length;
  const skillCompletionPct = skillLessons.length
    ? Math.round((completedInSkill / skillLessons.length) * 100)
    : 0;

  const ratingLabels: Record<number, { label: string; emoji: string }> = {
    1: { label: "خیلی سخت بود", emoji: "🌱" },
    2: { label: "نیاز به تمرین بیشتر", emoji: "🌿" },
    3: { label: "خوب و قابل قبول", emoji: "✨" },
    4: { label: "مسلط و رضایت‌بخش", emoji: "🔥" },
    5: { label: "عالی و اثرگذار", emoji: "👑" },
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Skill Track Selector Pills */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {skills.map((skill) => {
          const isSelected = skill.slug === selectedSkillSlug;
          const sLessons = lessons.filter((l) => l.skillSlug === skill.slug);
          const sDone = sLessons.filter(
            (l) => getLessonStatus(l.id)?.status === "completed"
          ).length;
          const sPct = sLessons.length
            ? Math.round((sDone / sLessons.length) * 100)
            : 0;

          return (
            <button
              key={skill.slug}
              type="button"
              onClick={() =>
                onSelectSkill(
                  skill.slug as
                    | "communication"
                    | "time-focus"
                    | "emotional-intelligence"
                )
              }
              className={`flex flex-col justify-between rounded-2xl border p-4 text-right transition-all ${
                isSelected
                  ? "border-[#146C54] bg-white shadow-md ring-2 ring-[#146C54]/15"
                  : "border-[#18221F]/8 bg-[#F3EFE6]/60 hover:bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-lg px-2.5 py-1 text-xs font-extrabold"
                  style={{
                    backgroundColor: skill.badgeBg,
                    color: skill.color,
                  }}
                >
                  {skill.title}
                </span>
                <span className="text-xs font-extrabold text-[#52605B]">
                  {toPersianDigits(sDone)} از {toPersianDigits(sLessons.length)}{" "}
                  درس
                </span>
              </div>

              <p className="mt-2 line-clamp-1 text-xs text-[#52605B]">
                {skill.subtitle}
              </p>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E5E0D5]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${sPct}%`,
                    backgroundColor: skill.color,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split Layout: Lesson Roadmap (Right in RTL) + Active Lesson Studio (Left in RTL) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar: Structured Lesson List (4 cols on desktop) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-3xl border border-[#18221F]/10 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between border-b border-[#F3EFE6] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#18221F]">
                  نقشه درس‌های «{currentSkill?.title}»
                </h2>
                <p className="text-xs text-[#52605B]">
                  {toPersianDigits(skillCompletionPct)}٪ مسیر تکمیل شده
                </p>
              </div>
              <span className="rounded-xl bg-[#ECFDF5] px-2.5 py-1 text-xs font-extrabold text-[#146C54]">
                {toPersianDigits(completedInSkill)}/{toPersianDigits(skillLessons.length)}
              </span>
            </div>

            <div className="space-y-2.5">
              {skillLessons.map((lesson) => {
                const prog = getLessonStatus(lesson.id);
                const status = prog?.status || "locked";
                const isActive = activeLesson?.id === lesson.id;

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setActiveLessonId(lesson.id)}
                    className={`group relative flex w-full items-start gap-3 rounded-2xl border p-3.5 text-right transition-all ${
                      isActive
                        ? "border-[#146C54] bg-[#ECFDF5]/60 shadow-sm ring-2 ring-[#146C54]/20"
                        : status === "completed"
                          ? "border-[#146C54]/20 bg-[#FAF8F5] hover:bg-white"
                          : status === "in_progress"
                            ? "border-[#D97736]/40 bg-[#FFF7ED]/70 hover:bg-white"
                            : "border-[#18221F]/8 bg-[#F3EFE6]/40 opacity-80 hover:opacity-100"
                    }`}
                  >
                    {/* Status Icon Badge */}
                    <div className="mt-0.5 shrink-0">
                      {status === "completed" ? (
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#146C54] text-white shadow-sm">
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                      ) : status === "in_progress" ? (
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D97736] text-white shadow-sm">
                          <Flame className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E5E0D5] text-[#52605B]">
                          <Lock className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    {/* Lesson Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-[11px] font-bold text-[#52605B]">
                          درس {toPersianDigits(lesson.orderIndex)} •{" "}
                          {toPersianDigits(lesson.durationMinutes)} دقیقه
                        </span>

                        {status === "completed" && (
                          <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-extrabold text-[#146C54]">
                            کامل‌شده ✓
                          </span>
                        )}
                        {status === "in_progress" && (
                          <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-extrabold text-[#D97736]">
                            در حال تمرین
                          </span>
                        )}
                        {status === "locked" && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                            قفل‌شده
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1 text-xs sm:text-sm font-extrabold leading-snug text-[#18221F]">
                        {lesson.title}
                      </h3>

                      {prog?.lastSelfRating && (
                        <div className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-amber-600">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          <span>
                            امتیاز خودارزیابی شما:{" "}
                            {toPersianDigits(prog.lastSelfRating)} از ۵
                          </span>
                        </div>
                      )}
                    </div>

                    <ChevronLeft
                      className={`mt-2 h-4 w-4 shrink-0 transition ${
                        isActive ? "text-[#146C54]" : "text-slate-300"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Content: Active Lesson & Practice Studio (8 cols on desktop) */}
        {activeLesson && (
          <div className="lg:col-span-8 space-y-6">
            {/* 1. COMPACT LESSON HEADER + MICRO-VIDEO + KEY TAKEAWAYS */}
            <div className="rounded-3xl border border-[#18221F]/10 bg-white p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-xl bg-[#146C54]/10 px-3 py-1 text-xs font-extrabold text-[#146C54]">
                    درس {toPersianDigits(activeLesson.orderIndex)} از{" "}
                    {toPersianDigits(skillLessons.length)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#F3EFE6] px-3 py-1 text-xs font-bold text-[#52605B]">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      ویدیو کوتاه: {toPersianDigits(activeLesson.durationMinutes)}{" "}
                      دقیقه
                    </span>
                  </span>
                </div>

                {activeProgress?.status === "completed" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3.5 py-1 text-xs font-extrabold text-[#146C54]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>این درس را تکمیل کرده‌اید (امکان ثبت بازتاب مجدد)</span>
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#18221F]">
                  {activeLesson.title}
                </h1>
                <p className="mt-1.5 text-sm text-[#52605B]">
                  {activeLesson.subtitle}
                </p>
              </div>

              {/* Interactive Micro-Video Player Card */}
              <div className="overflow-hidden rounded-2xl border border-[#18221F]/10 bg-[#18221F] text-white">
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#A7F3D0]">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>
                          فصل فعلی:{" "}
                          {activeLesson.videoChapters[activeChapterIdx]?.title}
                        </span>
                      </span>
                      <p className="text-xs sm:text-sm leading-relaxed text-slate-200 pt-1">
                        {
                          activeLesson.videoChapters[activeChapterIdx]
                            ?.summary
                        }
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsPlayingVideo((p) => !p)}
                      className="flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-[#198265]"
                    >
                      {isPlayingVideo ? (
                        <>
                          <PauseCircle className="h-5 w-5" />
                          <span>توقف پخش درس</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-5 w-5" />
                          <span>پخش خلاصه تصویری درس</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Chapter Timeline Buttons */}
                  <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {activeLesson.videoChapters.map((ch, idx) => {
                      const selected = idx === activeChapterIdx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setActiveChapterIdx(idx);
                            setIsPlayingVideo(true);
                          }}
                          className={`rounded-xl border p-2.5 text-right text-xs transition ${
                            selected
                              ? "border-[#A7F3D0] bg-white/15 font-bold text-white"
                              : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          <span className="block text-[10px] text-[#A7F3D0]">
                            دقیقه {ch.time}
                          </span>
                          <span className="mt-0.5 line-clamp-1 block">
                            {ch.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Summary Bar */}
                <div className="border-t border-white/10 bg-black/25 px-5 py-3 text-xs leading-relaxed text-slate-300">
                  <strong className="text-[#A7F3D0]">چکیده درس: </strong>
                  {activeLesson.videoSummary}
                </div>
              </div>

              {/* Key Takeaways (3 to 5 Bullets) */}
              <div className="rounded-2xl border border-[#18221F]/8 bg-[#FAF8F5] p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#18221F]">
                  <Lightbulb className="h-4 w-4 text-[#D97736]" />
                  <span>نکات کلیدی این درس (قبل از تمرین مرور کن):</span>
                </div>
                <ul className="space-y-2.5">
                  {activeLesson.keyTakeaways.map((tip, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed text-[#18221F]"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#146C54]/15 text-[11px] font-extrabold text-[#146C54]">
                        {toPersianDigits(idx + 1)}
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 2. THE HEART OF ROOYESH: ELEVATED PRACTICAL EXERCISE & REFLECTION STUDIO */}
            <div className="relative overflow-hidden rounded-3xl border-2 border-[#146C54] bg-gradient-to-b from-[#ECFDF5]/70 via-white to-white p-6 sm:p-8 shadow-[0_20px_50px_-15px_rgba(20,108,84,0.16)] space-y-6">
              {/* Prominent Header Badge */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#146C54]/15 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#146C54] text-white shadow-md shadow-[#146C54]/25">
                    <Target className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#D97736] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      <Sparkles className="h-3 w-3" />
                      <span>قلب یادگیری رویش: تمرین عملی و بازتاب</span>
                    </span>
                    <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-[#18221F]">
                      {activeLesson.exerciseTitle}
                    </h2>
                  </div>
                </div>
              </div>

              {/* Practical Scenario & Actionable Checklist */}
              <div className="rounded-2xl border border-[#D97736]/30 bg-[#FFF7ED] p-5 space-y-4">
                <div>
                  <span className="text-xs font-extrabold text-[#9A3412]">
                    🎯 سناریوی ماموریت امروز شما در دنیای واقعی:
                  </span>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#18221F]">
                    {activeLesson.exerciseScenario}
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-bold text-[#9A3412]">
                    گام‌های اجرای تمرین (با انجام هر گام تیک بزنید):
                  </span>
                  {activeLesson.exerciseSteps.map((step, idx) => {
                    const checked = Boolean(checkedSteps[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleToggleStep(idx)}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-right text-xs sm:text-sm transition ${
                          checked
                            ? "border-[#146C54]/40 bg-[#ECFDF5] font-bold text-[#065F46] line-through"
                            : "border-[#D97736]/20 bg-white text-[#18221F] hover:border-[#D97736]"
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="h-5 w-5 shrink-0 text-[#146C54]" />
                        ) : (
                          <Square className="h-5 w-5 shrink-0 text-[#D97736]" />
                        )}
                        <span>{step}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reflection Submission Form */}
              <form onSubmit={handleSubmitReflection} className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PenTool className="h-5 w-5 text-[#146C54]" />
                    <h3 className="text-base font-extrabold text-[#18221F]">
                      ثبت بازتاب شخصی شما بعد از انجام تمرین
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleFillSampleReflection}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#146C54]/30 bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#146C54] transition hover:bg-[#D1FAE5]"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>درج الگوی نمونه برای تست سریع</span>
                  </button>
                </div>

                {errorMsg && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
                    {errorMsg}
                  </div>
                )}

                {/* Reflection Question 1: What did you do? */}
                <div className="space-y-2">
                  <label className="block text-xs sm:text-sm font-extrabold text-[#18221F]">
                    ۱. چه کاری انجام دادید؟{" "}
                    <span className="font-normal text-[#52605B]">
                      ({activeLesson.reflectionPromptWhat})
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    value={actionText}
                    onChange={(e) => setActionText(e.target.value)}
                    placeholder="بنویسید در چه موقعیتی تمرین را اجرا کردید، چه گفتید یا چه اقدامی انجام دادید..."
                    className="w-full rounded-2xl border border-[#18221F]/15 bg-[#FAF8F5] p-4 text-sm leading-relaxed text-[#18221F] focus:border-[#146C54] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Reflection Question 2: How did you feel? */}
                <div className="space-y-2">
                  <label className="block text-xs sm:text-sm font-extrabold text-[#18221F]">
                    ۲. چه احساسی داشتید؟{" "}
                    <span className="font-normal text-[#52605B]">
                      ({activeLesson.reflectionPromptFeel})
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    value={feelingText}
                    onChange={(e) => setFeelingText(e.target.value)}
                    placeholder="بنویسید قبل، حین و بعد از انجام این تمرین چه حسی در ذهن و بدنتان تجربه کردید..."
                    className="w-full rounded-2xl border border-[#18221F]/15 bg-[#FAF8F5] p-4 text-sm leading-relaxed text-[#18221F] focus:border-[#146C54] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Self-Rating 1 to 5 */}
                <div className="rounded-2xl border border-[#18221F]/10 bg-[#FAF8F5] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm font-extrabold text-[#18221F]">
                      ۳. به عملکرد و حضور ذهن خودتان در این تمرین از ۱ تا ۵ چه امتیازی می‌دهید؟
                    </span>
                    <span className="rounded-full bg-[#146C54]/10 px-3 py-1 text-xs font-extrabold text-[#146C54]">
                      {ratingLabels[selfRating]?.emoji}{" "}
                      {ratingLabels[selfRating]?.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((num) => {
                      const active = selfRating === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setSelfRating(num)}
                          className={`flex min-h-[48px] flex-col items-center justify-center rounded-2xl border font-extrabold transition ${
                            active
                              ? "border-[#146C54] bg-[#146C54] text-white shadow-md"
                              : "border-[#18221F]/10 bg-white text-[#18221F] hover:border-[#146C54]/40"
                          }`}
                        >
                          <span className="text-base">{toPersianDigits(num)}</span>
                          <span className="text-[10px] opacity-85">
                            {ratingLabels[num]?.emoji}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Prominent Primary CTA Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-[#146C54] px-6 py-4 text-base sm:text-lg font-extrabold text-white shadow-xl shadow-[#146C54]/25 transition hover:bg-[#0F5441] active:scale-[0.99] disabled:opacity-50"
                >
                  <CheckCircle2 className="h-6 w-6" />
                  <span>
                    {submitting
                      ? "در حال ثبت بازتاب و محاسبه امتیاز..."
                      : "ثبت بازتاب و تکمیل درس"}
                  </span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
