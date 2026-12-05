"use client";

import React, { useState } from "react";
import {
  ASSESSMENT_QUESTIONS,
  toPersianDigits,
  SKILLS_SEED,
} from "@/lib/rooyesh-data";
import { SkillRadarChart } from "@/components/SkillRadarChart";
import {
  Compass,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Zap,
  RotateCcw,
} from "lucide-react";

interface AssessmentViewProps {
  userId: number;
  currentCommScore: number;
  currentTimeScore: number;
  currentEqScore: number;
  onAssessmentSaved: (
    updatedState: unknown,
    recommendedSkillSlug: "communication" | "time-focus" | "emotional-intelligence"
  ) => void;
  onStartRecommendedPath: (
    skillSlug: "communication" | "time-focus" | "emotional-intelligence"
  ) => void;
}

export function AssessmentView({
  userId,
  currentCommScore,
  currentTimeScore,
  currentEqScore,
  onAssessmentSaved,
  onStartRecommendedPath,
}: AssessmentViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);
  const [saving, setSaving] = useState(false);

  const [finalScores, setFinalScores] = useState<{
    commScore: number;
    timeScore: number;
    eqScore: number;
    recommendedSkillSlug: "communication" | "time-focus" | "emotional-intelligence";
  }>({
    commScore: currentCommScore,
    timeScore: currentTimeScore,
    eqScore: currentEqScore,
    recommendedSkillSlug: "time-focus",
  });

  const currentQuestion = ASSESSMENT_QUESTIONS[currentIndex];
  const progressPct = Math.round(
    ((currentIndex + 1) / ASSESSMENT_QUESTIONS.length) * 100
  );

  const computeAndSubmitScores = async (answerMap: Record<number, number>) => {
    setSaving(true);
    // Each skill has 5 questions, each scored 1..4 -> total 5..20 -> map to 25..100
    const calcSkill = (slug: string) => {
      const qs = ASSESSMENT_QUESTIONS.filter((q) => q.skillSlug === slug);
      const sum = qs.reduce((acc, q) => acc + (answerMap[q.id] || 3), 0);
      return Math.round((sum / 20) * 100);
    };

    const commScore = calcSkill("communication");
    const timeScore = calcSkill("time-focus");
    const eqScore = calcSkill("emotional-intelligence");

    let recommendedSkillSlug:
      | "communication"
      | "time-focus"
      | "emotional-intelligence" = "communication";
    if (timeScore <= commScore && timeScore <= eqScore) {
      recommendedSkillSlug = "time-focus";
    } else if (eqScore <= commScore && eqScore <= timeScore) {
      recommendedSkillSlug = "emotional-intelligence";
    }

    try {
      const res = await fetch("/api/assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          commScore,
          timeScore,
          eqScore,
        }),
      });
      const data = await res.json();
      setFinalScores({
        commScore,
        timeScore,
        eqScore,
        recommendedSkillSlug,
      });
      setShowResults(true);
      onAssessmentSaved(data, recommendedSkillSlug);
    } catch (err) {
      console.error("Failed to save assessment:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleSelectOption = (score: number) => {
    const updated = { ...answers, [currentQuestion.id]: score };
    setAnswers(updated);

    if (currentIndex < ASSESSMENT_QUESTIONS.length - 1) {
      setTimeout(() => {
        setCurrentIndex((prev) => prev + 1);
      }, 180);
    } else {
      computeAndSubmitScores(updated);
    }
  };

  const handleQuickFillDemo = () => {
    const demoAnswers: Record<number, number> = {
      1: 3,
      2: 2,
      3: 3,
      4: 3,
      5: 3, // comm = 14/20 = 70
      6: 2,
      7: 2,
      8: 2,
      9: 3,
      10: 2, // time = 11/20 = 55
      11: 3,
      12: 4,
      13: 3,
      14: 3,
      15: 3, // eq = 16/20 = 80
    };
    setAnswers(demoAnswers);
    computeAndSubmitScores(demoAnswers);
  };

  const recommendedSkillMeta =
    SKILLS_SEED.find((s) => s.slug === finalScores.recommendedSkillSlug) ||
    SKILLS_SEED[1];

  if (showResults) {
    return (
      <div className="animate-scale-pop mx-auto max-w-3xl space-y-6">
        <div className="rounded-3xl border border-[#146C54]/20 bg-white p-6 sm:p-8 shadow-[0_16px_40px_-12px_rgba(24,34,31,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3EFE6] pb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3.5 py-1 text-xs font-extrabold text-[#146C54]">
                <Sparkles className="h-4 w-4" />
                <span>تحلیل آزمون سطح‌سنجی شما آماده شد</span>
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#18221F]">
                نقشه راداری مهارت‌های نرم شما
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setCurrentIndex(0);
                setShowResults(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#18221F]/15 px-4 py-2 text-xs font-bold text-[#52605B] hover:bg-[#F3EFE6]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>شرکت مجدد در آزمون</span>
            </button>
          </div>

          <div className="mt-6 grid items-center gap-8 md:grid-cols-2">
            <div className="rounded-2xl bg-[#FAF8F5] p-4">
              <SkillRadarChart
                commScore={finalScores.commScore}
                timeScore={finalScores.timeScore}
                eqScore={finalScores.eqScore}
                initialCommScore={finalScores.commScore}
                initialTimeScore={finalScores.timeScore}
                initialEqScore={finalScores.eqScore}
              />
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-extrabold text-[#18221F]">
                تفکیک امتیازات شما از ۱۰۰:
              </h3>

              {[
                {
                  slug: "communication",
                  title: "ارتباط مؤثر",
                  score: finalScores.commScore,
                  color: "#2563EB",
                  bg: "#EFF6FF",
                },
                {
                  slug: "time-focus",
                  title: "مدیریت زمان و تمرکز",
                  score: finalScores.timeScore,
                  color: "#D97736",
                  bg: "#FFF7ED",
                },
                {
                  slug: "emotional-intelligence",
                  title: "هوش هیجانی پایه",
                  score: finalScores.eqScore,
                  color: "#146C54",
                  bg: "#ECFDF5",
                },
              ].map((item) => (
                <div
                  key={item.slug}
                  className="rounded-2xl border border-[#18221F]/8 bg-[#FAF8F5] p-3.5"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                    <span className="text-[#18221F]">{item.title}</span>
                    <span style={{ color: item.color }} className="text-sm font-extrabold">
                      {toPersianDigits(item.score)} از ۱۰۰
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5E0D5]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${item.score}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Personalized Recommendation Card */}
          <div className="mt-7 rounded-2xl border-2 border-[#146C54] bg-gradient-to-l from-[#146C54] to-[#0F5240] p-6 text-white shadow-lg">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-[#A7F3D0]">
                  پیشنهاد هوشمند مسیر شروع
                </span>
                <h3 className="text-xl font-extrabold">
                  مسیر «{recommendedSkillMeta.title}» بهترین نقطه شروع توست!
                </h3>
                <p className="text-xs leading-relaxed text-emerald-50/90">
                  بر اساس پاسخ‌هات، تمرکز روی این مهارت بیشترین تاثیر ملموس رو در کاهش
                  استرس روزانه و افزایش کیفیت کار و ارتباطت خواهد گذاشت. درس اول این
                  مسیر همین الان برات باز شده است.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartRecommendedPath(finalScores.recommendedSkillSlug)
                }
                className="flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#D97736] px-6 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#C26225]"
              >
                <span>شروع تمرین در این مسیر</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in mx-auto max-w-2xl space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#18221F]/8 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#146C54]/10 text-[#146C54]">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-[#18221F]">
              آزمون سطح‌سنجی مهارت‌های نرم
            </h1>
            <p className="text-xs text-[#52605B]">
              سوال {toPersianDigits(currentIndex + 1)} از{" "}
              {toPersianDigits(ASSESSMENT_QUESTIONS.length)} • بخش:{" "}
              <strong className="text-[#146C54]">{currentQuestion.skillTitle}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleQuickFillDemo}
          disabled={saving}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D97736]/30 bg-[#FFF7ED] px-3.5 py-2 text-xs font-bold text-[#9A3412] transition hover:bg-[#FFEDD5]"
        >
          <Zap className="h-3.5 w-3.5 text-[#D97736]" />
          <span>تکمیل سریع آزمایشی و مشاهده رادار</span>
        </button>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-[#18221F]/10 bg-white p-6 sm:p-8 shadow-[0_12px_32px_-8px_rgba(24,34,31,0.06)]">
        {/* Progress bar */}
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#52605B]">
            <span>پیشرفت آزمون</span>
            <span className="text-[#146C54]">{toPersianDigits(progressPct)}٪</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
            <div
              className="h-full rounded-full bg-[#146C54] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Scenario Question */}
        <div className="mb-6">
          <span className="inline-block rounded-lg bg-[#F3EFE6] px-3 py-1 text-xs font-bold text-[#52605B]">
            موقعیت واقعی شماره {toPersianDigits(currentQuestion.id)}
          </span>
          <h2 className="mt-3 text-lg sm:text-xl font-extrabold leading-relaxed text-[#18221F]">
            {currentQuestion.question}
          </h2>
        </div>

        {/* Options */}
        <div className="space-y-3">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = answers[currentQuestion.id] === opt.score;
            return (
              <button
                key={idx}
                type="button"
                disabled={saving}
                onClick={() => handleSelectOption(opt.score)}
                className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-right text-sm font-medium leading-relaxed transition ${
                  isSelected
                    ? "border-[#146C54] bg-[#ECFDF5] font-bold text-[#18221F] shadow-sm"
                    : "border-[#18221F]/10 bg-[#FAF8F5] text-[#18221F] hover:border-[#146C54]/40 hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      isSelected
                        ? "bg-[#146C54] text-white"
                        : "bg-white text-[#52605B] border border-[#18221F]/15"
                    }`}
                  >
                    {toPersianDigits(idx + 1)}
                  </span>
                  <span>{opt.label}</span>
                </div>
                {isSelected && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#146C54]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Navigation footer */}
        <div className="mt-7 flex items-center justify-between border-t border-[#F3EFE6] pt-4">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#18221F]/15 px-4 py-2 text-xs font-bold text-[#52605B] disabled:opacity-40"
          >
            <ArrowRight className="h-4 w-4" />
            <span>سوال قبلی</span>
          </button>

          <span className="text-xs text-[#52605B]">
            با انتخاب هر گزینه خودکار به سوال بعد می‌روید
          </span>
        </div>
      </div>
    </div>
  );
}
