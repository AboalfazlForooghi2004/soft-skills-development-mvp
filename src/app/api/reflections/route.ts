import { currentDemoUser, privateJson, sameOrigin } from "@/lib/demo-session";
import { isDemoEnabled, demoUnavailable } from "@/lib/demo-policy";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { users, lessons, userLessonProgress, reflections } from "@/db/schema";
import { getFullPlatformState } from "@/lib/db-seed";
import { generateSmartEncouragement, STREAK_MILESTONES } from "@/lib/rooyesh-data";
import { activityStats, calendarDay } from "@/lib/domain/activity";
import { eq, and, sql } from "drizzle-orm";
export async function POST(request: NextRequest) {
  if (!isDemoEnabled()) return demoUnavailable();
  if (!sameOrigin(request)) return privateJson({error:"درخواست نامعتبر"},403);
  try {
    const userId = await currentDemoUser();
    if (!userId) return privateJson({error:"ابتدا وارد شوید"},401);
    const body = await request.json().catch(()=>null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return privateJson({error:"درخواست نامعتبر"},400);
    if (body.userId !== undefined && body.userId !== userId) return privateJson({error:"دسترسی غیرمجاز"},403);
    const {lessonId,selfRating} = body;
    const actionText = typeof body.actionText === "string" ? body.actionText.trim() : "";
    const feelingText = typeof body.feelingText === "string" ? body.feelingText.trim() : "";
    if (!Number.isSafeInteger(lessonId) || lessonId < 1 || !Number.isInteger(selfRating) || selfRating < 1 || selfRating > 5 ||
        actionText.length < 10 || actionText.length > 5000 || feelingText.length < 8 || feelingText.length > 5000)
      return privateJson({error:"اطلاعات تمرین نامعتبر است"},400);
    await getFullPlatformState(userId);
    const result = await db.transaction(async tx => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(21839102, ${userId})`);
      const [user] = await tx.select().from(users).where(eq(users.id,userId));
      if (!user?.onboardingCompleted || !user.assessmentCompleted) return {error:"ابتدا سطح‌سنجی را تکمیل کنید",status:409} as const;
      const [lesson] = await tx.select().from(lessons).where(eq(lessons.id,lessonId));
      if (!lesson) return {error:"درس یافت نشد",status:404} as const;
      const [progress] = await tx.select().from(userLessonProgress).where(and(eq(userLessonProgress.userId,userId),eq(userLessonProgress.lessonId,lessonId)));
      if (!progress || !["in_progress","completed"].includes(progress.status)) return {error:"این درس هنوز باز نشده است",status:409} as const;
      const now = new Date();
      const history = await tx.select().from(reflections).where(eq(reflections.userId,userId));
      const duplicate = history.find(r=>r.lessonId===lessonId && r.actionText===actionText && r.feelingText===feelingText && r.selfRating===selfRating && calendarDay(r.createdAt)===calendarDay(now));
      if (duplicate) return {duplicate:true} as const;
      const before = activityStats(history.map(r=>r.createdAt),now);
      const stats = activityStats([...history.map(r=>r.createdAt),now],now);
      const [reflection] = await tx.insert(reflections).values({userId,lessonId,skillSlug:lesson.skillSlug,lessonTitle:lesson.title,actionText,feelingText,selfRating,
        aiEncouragement:generateSmartEncouragement({selfRating,streakCount:stats.streakCount,skillSlug:lesson.skillSlug,lessonTitle:lesson.title}),createdAt:now}).returning();
      await tx.update(userLessonProgress).set({status:"completed",lastSelfRating:selfRating,completedAt:progress.completedAt ?? now}).where(eq(userLessonProgress.id,progress.id));
      const [next] = await tx.select().from(lessons).where(and(eq(lessons.skillSlug,lesson.skillSlug),eq(lessons.orderIndex,lesson.orderIndex+1)));
      let unlockedNextLessonTitle: string | null = null;
      if (next) {
        const updated = await tx.update(userLessonProgress).set({status:"in_progress"}).where(and(eq(userLessonProgress.userId,userId),eq(userLessonProgress.lessonId,next.id),eq(userLessonProgress.status,"locked"))).returning({id:userLessonProgress.id});
        if(updated.length) unlockedNextLessonTitle = next.title;
      }
      await tx.update(users).set({streakCount:stats.streakCount,longestStreak:stats.longestStreak,weeklyCompletedDays:stats.weeklyCompletedDays,daysSinceLastPractice:stats.daysSinceLastPractice}).where(eq(users.id,userId));
      const milestoneReached = stats.streakCount > before.streakCount ? STREAK_MILESTONES.find(m=>m.days===stats.streakCount) ?? null : null;
      return {celebration:{reflection,lessonTitle:lesson.title,skillSlug:lesson.skillSlug,scoreBoost:0,newStreakCount:stats.streakCount,milestoneReached,unlockedNextLessonTitle}} as const;
    });
    if ("error" in result) return privateJson({error:result.error},result.status);
    return privateJson({...await getFullPlatformState(userId),...result});
  } catch { return privateJson({error:"خطا در ثبت بازتاب تمرین"},500); }
}
