import { isDemoEnabled, demoUnavailable } from "@/lib/demo-policy";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getFullPlatformState, ensureSeeded } from "@/lib/db-seed";
import { toEnglishDigits } from "@/lib/rooyesh-data";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  if (!isDemoEnabled()) return demoUnavailable();
  try {
    await ensureSeeded();
    const body = await request.json();
    const { action } = body;

    if (action === "verify_otp") {
      const rawPhone = toEnglishDigits(String(body.phone || "")).trim();
      if (!/^09\d{9}$/.test(rawPhone) || toEnglishDigits(String(body.code || "")).trim() !== "12345") {
        return NextResponse.json({ error: "شماره یا کد آزمایشی نامعتبر است." }, { status: 400 });
      }
      const isNewOnboardingDemo = Boolean(body.startFreshOnboarding);

      const existing = await db
        .select()
        .from(users)
        .where(eq(users.phone, rawPhone));

      let targetUser = existing[0];

      if (!targetUser) {
        const [created] = await db
          .insert(users)
          .values({
            phone: rawPhone,
            name: "کاربر جدید رویش",
            avatarId: "cypress",
            mainGoal:
              "بتونم در جلسات کاری نظرم رو با اعتمادبه‌نفس و بدون استرس بیان کنم",
            weeklyTargetDays: 4,
            weeklyCompletedDays: 1,
            streakCount: 1,
            longestStreak: 1,
            daysSinceLastPractice: 0,
            onboardingCompleted: false,
            assessmentCompleted: false,
            commScore: 50,
            timeScore: 50,
            eqScore: 50,
            initialCommScore: 50,
            initialTimeScore: 50,
            initialEqScore: 50,
            recommendedSkillSlug: "communication",
          })
          .returning();
        targetUser = created;
      } else if (isNewOnboardingDemo) {
        const [updated] = await db
          .update(users)
          .set({
            onboardingCompleted: false,
          })
          .where(eq(users.id, targetUser.id))
          .returning();
        targetUser = updated;
      }

      const state = await getFullPlatformState(targetUser.id);
      return NextResponse.json({
        ...state,
        message: "ورود با موفقیت انجام شد",
      });
    }

    if (action === "complete_onboarding") {
      const userId = Number(body.userId);
      const name = String(body.name || "کاربر رویش").trim();
      const mainGoal = String(
        body.mainGoal ||
          "بتونم در جلسات کاری نظرم رو با اعتمادبه‌نفس و بدون استرس بیان کنم"
      ).trim();
      const avatarId = String(body.avatarId || "cypress");
      const weeklyTargetDays = Number(body.weeklyTargetDays || 4);

      await db
        .update(users)
        .set({
          name,
          mainGoal,
          avatarId,
          weeklyTargetDays,
          onboardingCompleted: true,
        })
        .where(eq(users.id, userId));

      const state = await getFullPlatformState(userId);
      return NextResponse.json({
        ...state,
        redirectToAssessment: true,
      });
    }

    if (action === "update_profile") {
      const userId = Number(body.userId);
      const updatePatch: Partial<typeof users.$inferInsert> = {};

      if (body.name !== undefined) updatePatch.name = String(body.name).trim();
      if (body.mainGoal !== undefined)
        updatePatch.mainGoal = String(body.mainGoal).trim();
      if (body.avatarId !== undefined) updatePatch.avatarId = String(body.avatarId);
      if (body.weeklyTargetDays !== undefined)
        updatePatch.weeklyTargetDays = Number(body.weeklyTargetDays);
      if (body.reminderEnabled !== undefined)
        updatePatch.reminderEnabled = Boolean(body.reminderEnabled);
      if (body.reminderTime !== undefined)
        updatePatch.reminderTime = String(body.reminderTime);
      if (body.streakCount !== undefined) {
        updatePatch.streakCount = Number(body.streakCount);
        updatePatch.longestStreak = Math.max(
          Number(body.streakCount),
          7
        );
      }
      if (body.daysSinceLastPractice !== undefined) {
        updatePatch.daysSinceLastPractice = Number(body.daysSinceLastPractice);
      }
      if (body.weeklyCompletedDays !== undefined) {
        updatePatch.weeklyCompletedDays = Number(body.weeklyCompletedDays);
      }

      await db.update(users).set(updatePatch).where(eq(users.id, userId));
      const state = await getFullPlatformState(userId);
      return NextResponse.json(state);
    }

    return NextResponse.json({ error: "عملیات نامعتبر" }, { status: 400 });
  } catch (error) {
    console.error("Error in auth/otp route:", error);
    return NextResponse.json(
      { error: "خطا در پردازش درخواست احراز هویت" },
      { status: 500 }
    );
  }
}
