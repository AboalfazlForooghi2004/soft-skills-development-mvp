"use client";

import React from "react";
import { toPersianDigits, type StreakMilestone } from "@/lib/rooyesh-data";
import {
  Sparkles,
  Flame,
  Trophy,
  CheckCircle2,
  ArrowLeft,
  Star,
  X,
} from "lucide-react";

export interface CelebrationData {
  lessonTitle: string;
  skillSlug: string;
  scoreBoost: number;
  newStreakCount: number;
  milestoneReached: StreakMilestone | null;
  unlockedNextLessonTitle: string | null;
  reflection: {
    selfRating: number;
    aiEncouragement: string;
  };
}

interface CelebrationModalProps {
  data: CelebrationData | null;
  onClose: () => void;
  onGoToDashboard: () => void;
}

export function CelebrationModal({
  data,
  onClose,
  onGoToDashboard,
}: CelebrationModalProps) {
  if (!data) return null;

  const skillName =
    data.skillSlug === "communication"
      ? "ارتباط مؤثر"
      : data.skillSlug === "time-focus"
        ? "مدیریت زمان و تمرکز"
        : "هوش هیجانی پایه";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18221F]/60 p-4 backdrop-blur-sm">
      <div className="animate-scale-pop relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#146C54]/20 bg-white shadow-2xl">
        {/* Top Decorative Celebration Banner */}
        <div className="relative bg-gradient-to-br from-[#146C54] via-[#0F5240] to-[#18221F] px-6 py-7 text-center text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute left-4 top-4 rounded-full bg-white/15 p-2 text-white/80 hover:bg-white/25 hover:text-white"
            aria-label="بستن"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Animated Trophy / Sparkle Icon */}
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#D97736] text-white shadow-lg shadow-[#D97736]/40 animate-float">
            <Trophy className="h-8 w-8" />
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#A7F3D0]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>تمرین عملی و بازتاب با موفقیت ثبت شد!</span>
          </span>

          <h2 className="mt-2.5 text-xl sm:text-2xl font-extrabold">
            آفرین! یک قدم واقعی دیگه در مسیر رشد 🌱
          </h2>
          <p className="mt-1 text-xs text-emerald-100/90">
            درس «{data.lessonTitle}» تکمیل شد
          </p>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6">
          {/* Stats Pills */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl border border-[#146C54]/15 bg-[#ECFDF5] p-3">
              <span className="block text-[11px] font-bold text-[#065F46]">
                رشد مهارت
              </span>
              <span className="mt-1 block text-base font-extrabold text-[#146C54]">
                +{toPersianDigits(data.scoreBoost)} واحد
              </span>
              <span className="text-[10px] text-[#065F46]">{skillName}</span>
            </div>

            <div className="rounded-2xl border border-[#D97736]/25 bg-[#FFF7ED] p-3">
              <span className="block text-[11px] font-bold text-[#9A3412]">
                استریک فعلی
              </span>
              <span className="mt-1 flex items-center justify-center gap-1 text-base font-extrabold text-[#D97736]">
                <Flame className="h-4 w-4 fill-[#D97736]" />
                {toPersianDigits(data.newStreakCount)} روز
              </span>
              <span className="text-[10px] text-[#9A3412]">تمرین متوالی</span>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
              <span className="block text-[11px] font-bold text-amber-900">
                خودارزیابی شما
              </span>
              <span className="mt-1 flex items-center justify-center gap-1 text-base font-extrabold text-amber-600">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                {toPersianDigits(data.reflection.selfRating)} از ۵
              </span>
              <span className="text-[10px] text-amber-800">کیفیت اجرا</span>
            </div>
          </div>

          {/* Smart Contextual Encouragement Box */}
          <div className="rounded-2xl border border-[#146C54]/20 bg-[#FAF8F5] p-4">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-extrabold text-[#146C54]">
              <Sparkles className="h-4 w-4 text-[#D97736]" />
              <span>بازخورد هوشمند مربی رویش:</span>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#18221F]">
              {data.reflection.aiEncouragement}
            </p>
          </div>

          {/* Special Streak Milestone Badge if unlocked */}
          {data.milestoneReached && (
            <div className="rounded-2xl border-2 border-[#D97736] bg-gradient-to-l from-[#FFF7ED] to-[#FFEDD5] p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D97736] text-lg text-white shadow">
                  🔥
                </span>
                <div>
                  <span className="text-[11px] font-extrabold text-[#9A3412]">
                    نشان ویژه استریک باز شد: {data.milestoneReached.title}
                  </span>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#7C2D12]">
                    {data.milestoneReached.message}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Next Lesson Unlocked Notice */}
          {data.unlockedNextLessonTitle && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#18221F]/10 bg-[#F3EFE6]/70 px-4 py-3 text-xs text-[#18221F]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#146C54]" />
              <span>
                قفل درس بعدی باز شد:{" "}
                <strong className="font-extrabold">
                  {data.unlockedNextLessonTitle}
                </strong>
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={onGoToDashboard}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#146C54] px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-[#146C54]/20 transition hover:bg-[#0F5441]"
            >
              <span>مشاهده پیشرفت در داشبورد</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-2xl border border-[#18221F]/15 px-5 py-3 text-xs font-bold text-[#52605B] hover:bg-[#F3EFE6]"
            >
              ادامه مرور مسیر یادگیری
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
