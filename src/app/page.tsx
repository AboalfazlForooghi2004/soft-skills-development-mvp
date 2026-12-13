import { currentDemoUser } from "@/lib/demo-session";
import { DemoLogin } from "@/components/DemoLogin";
import { isDemoEnabled } from "@/lib/demo-policy";
import React from "react";
import { PublicPreview } from "@/components/PublicPreview";
import { getFullPlatformState } from "@/lib/db-seed";
import {
  RooyeshPlatformClient,
  type PlatformFullState,
} from "@/components/RooyeshPlatformClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (process.env.NODE_ENV === "production" && process.env.ROOYESH_PUBLIC_PREVIEW === "true") return <PublicPreview />;
  if (!isDemoEnabled()) {
    return <main className="mx-auto max-w-xl p-8 text-center">
      <h1 className="text-3xl font-bold text-[#146C54]">رویش</h1>
      <p className="mt-4">پلتفرم توسعه مهارت‌های نرم</p>
      <p className="mt-2 text-sm">نسخه عمومی هنوز فعال نشده است.</p>
    </main>;
  }
  const userId = await currentDemoUser();
  if (!userId) return <DemoLogin />;
  const rawState = await getFullPlatformState(userId);

  const serializedState: PlatformFullState = {
    user: {
      id: rawState.user.id,
      phone: rawState.user.phone,
      name: rawState.user.name,
      avatarId: rawState.user.avatarId,
      mainGoal: rawState.user.mainGoal,
      growthGoalId: rawState.user.growthGoalId,
      weeklyTargetDays: rawState.user.weeklyTargetDays,
      weeklyCompletedDays: rawState.user.weeklyCompletedDays,
      weekDays: rawState.user.weekDays,
      reminderEnabled: rawState.user.reminderEnabled,
      reminderTime: rawState.user.reminderTime,
      streakCount: rawState.user.streakCount,
      longestStreak: rawState.user.longestStreak,
      daysSinceLastPractice: rawState.user.daysSinceLastPractice,
      onboardingCompleted: rawState.user.onboardingCompleted,
      assessmentCompleted: rawState.user.assessmentCompleted,
      commScore: rawState.user.commScore,
      timeScore: rawState.user.timeScore,
      eqScore: rawState.user.eqScore,
      initialCommScore: rawState.user.initialCommScore,
      initialTimeScore: rawState.user.initialTimeScore,
      initialEqScore: rawState.user.initialEqScore,
      recommendedSkillSlug: rawState.user.recommendedSkillSlug,
    },
    skills: rawState.skills,
    lessons: rawState.lessons,
    progress: rawState.progress.map((p) => ({
      id: p.id,
      userId: p.userId,
      lessonId: p.lessonId,
      skillSlug: p.skillSlug,
      status: p.status,
      lastSelfRating: p.lastSelfRating,
      completedAt: p.completedAt ? p.completedAt.toISOString() : null,
    })),
    reflections: rawState.reflections.map((r) => ({
      id: r.id,
      userId: r.userId,
      lessonId: r.lessonId,
      skillSlug: r.skillSlug,
      lessonTitle: r.lessonTitle,
      actionText: r.actionText,
      feelingText: r.feelingText,
      selfRating: r.selfRating,
      aiEncouragement: r.aiEncouragement,
      createdAt: r.createdAt.toISOString(),
    })),
  };

  return <RooyeshPlatformClient initialState={serializedState} />;
}
