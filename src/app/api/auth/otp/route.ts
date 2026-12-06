import { isGoalId } from "@/lib/domain/learning-plan";
import { isDemoEnabled, demoUnavailable } from "@/lib/demo-policy";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getFullPlatformState, ensureSeeded } from "@/lib/db-seed";
import { toEnglishDigits, AVATAR_PRESETS } from "@/lib/rooyesh-data";
import { eq } from "drizzle-orm";
import { currentDemoUser, startDemoSession, revokeDemoSession, clearDemoCookie, privateJson, sameOrigin } from "@/lib/demo-session";

export async function POST(request: NextRequest) {
  if (!isDemoEnabled()) return demoUnavailable();
  if (!sameOrigin(request)) return privateJson({error: "درخواست نامعتبر"}, 403);
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return privateJson({error: "درخواست نامعتبر"}, 400);
    if (body.action === "verify_otp") {
      const phone = toEnglishDigits(String(body.phone || "")).trim();
      // Reserved synthetic numbers only; the fixed code is NOT real authentication.
      if (!/^0900000\d{4}$/.test(phone) || toEnglishDigits(String(body.code || "")).trim() !== "12345")
        return privateJson({error: "از شماره آزمایشی و کد ۱۲۳۴۵ استفاده کنید."}, 400);
      await ensureSeeded();
      await db.insert(users).values({
        phone, name: "کاربر جدید رویش", mainGoal: "", weeklyTargetDays: 4, weeklyCompletedDays: 0,
        streakCount: 0, longestStreak: 0, daysSinceLastPractice: 0, reminderEnabled: false,
        onboardingCompleted: false, assessmentCompleted: false,
        commScore: 0, timeScore: 0, eqScore: 0, initialCommScore: 0, initialTimeScore: 0, initialEqScore: 0,
        recommendedSkillSlug: "communication",
      }).onConflictDoNothing({target: users.phone});
      const [user] = await db.select({id: users.id}).from(users).where(eq(users.phone, phone));
      if (!user) return privateJson({error: "خطا در ورود"}, 500);
      const state = await getFullPlatformState(user.id);
      return startDemoSession(user.id, privateJson(state), request);
    }
    if (body.action === "logout") {
      await revokeDemoSession();
      return clearDemoCookie(privateJson({ok: true}), request);
    }
    const userId = await currentDemoUser();
    if (!userId) return privateJson({error: "ابتدا وارد شوید"}, 401);
    if (body.userId !== undefined && body.userId !== userId) return privateJson({error: "دسترسی غیرمجاز"}, 403);
    if (body.action !== "complete_onboarding" && body.action !== "update_profile")
      return privateJson({error: "عملیات نامعتبر"}, 400);
    const patch: Partial<typeof users.$inferInsert> = {};
    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 120) return privateJson({error: "نام نامعتبر"}, 400);
      patch.name = body.name.trim();
    }
    if (body.mainGoal !== undefined) {
      if (typeof body.mainGoal !== "string" || body.mainGoal.trim().length > 1000) return privateJson({error: "هدف نامعتبر"}, 400);
      patch.mainGoal = body.mainGoal.trim();
    }
    if (body.avatarId !== undefined) {
      if (!AVATAR_PRESETS.some(a => a.id === body.avatarId)) return privateJson({error: "آواتار نامعتبر"}, 400);
      patch.avatarId = body.avatarId;
    }
    if (body.growthGoalId !== undefined) {
      if (!isGoalId(body.growthGoalId)) return privateJson({error:"هدف مسیر نامعتبر"},400);
      patch.growthGoalId = body.growthGoalId;
    }
    if (body.weeklyTargetDays !== undefined) {
      if (!Number.isInteger(body.weeklyTargetDays) || body.weeklyTargetDays < 1 || body.weeklyTargetDays > 7) return privateJson({error: "هدف هفتگی نامعتبر"}, 400);
      patch.weeklyTargetDays = body.weeklyTargetDays;
    }
    if (body.reminderEnabled !== undefined) {
      if (typeof body.reminderEnabled !== "boolean") return privateJson({error: "یادآوری نامعتبر"}, 400);
      patch.reminderEnabled = body.reminderEnabled;
    }
    if (body.reminderTime !== undefined) {
      if (typeof body.reminderTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(body.reminderTime)) return privateJson({error: "زمان نامعتبر"}, 400);
      patch.reminderTime = body.reminderTime;
    }
    if (["streakCount", "longestStreak", "weeklyCompletedDays", "daysSinceLastPractice"].some(key => key in body))
      return privateJson({error: "شاخص فعالیت فقط توسط سرور تغییر می‌کند"}, 400);
    if (body.action === "complete_onboarding") {
      if (!patch.name || !patch.mainGoal || !patch.avatarId || !patch.weeklyTargetDays) return privateJson({error: "اطلاعات ناقص است"}, 400);
      patch.onboardingCompleted = true;
    }
    if (Object.keys(patch).length) await db.update(users).set(patch).where(eq(users.id, userId));
    return privateJson(await getFullPlatformState(userId));
  } catch {
    return privateJson({error: "خطا در پردازش درخواست"}, 500);
  }
}
