import { currentDemoUser, privateJson, sameOrigin } from "@/lib/demo-session";
import { isDemoEnabled, demoUnavailable } from "@/lib/demo-policy";
import { NextRequest } from "next/server";
import { db } from "@/db";
import {
  users,
  lessons,
  userLessonProgress,
  reflections,
} from "@/db/schema";
import { getFullPlatformState } from "@/lib/db-seed";
import {
  generateSmartEncouragement,
  STREAK_MILESTONES,
} from "@/lib/rooyesh-data";
import { eq, and } from "drizzle-orm";

export async function POST(request: NextRequest) {
  if (!isDemoEnabled()) return demoUnavailable();
  if (!sameOrigin(request)) return privateJson({error: "درخواست نامعتبر"}, 403);
  try {
    const userId = await currentDemoUser();
    if (!userId) return privateJson({error: "ابتدا وارد شوید"}, 401);
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return privateJson({error: "درخواست نامعتبر"}, 400);
    if (body.userId !== undefined && body.userId !== userId) return privateJson({error: "دسترسی غیرمجاز"}, 403);
    const lessonId = Number(body.lessonId);
    const actionText = String(body.actionText || "").trim();
    const feelingText = String(body.feelingText || "").trim();
    const selfRating = Math.min(5, Math.max(1, Number(body.selfRating || 4)));

    if (!actionText || !feelingText) {
      return NextResponse.json(
        { error: "لطفاً هر دو بخش «چه کاری انجام دادید» و «چه احساسی داشتید» را تکمیل کنید." },
      400
      );
    }

    const foundUsers = await db.select().from(users).where(eq(users.id, userId));
    const user = foundUsers[0];
    if (!user) {
      return privateJson({ error: "کاربر یافت نشد" }, 404);
    }

    const foundLessons = await db
      .select()
      .from(lessons)
      .where(eq(lessons.id, lessonId));
    const lesson = foundLessons[0];
    if (!lesson) {
      return privateJson({ error: "درس یافت نشد" }, 404);
    }

    const newStreakCount = user.streakCount + 1;
    const newLongestStreak = Math.max(user.longestStreak, newStreakCount);
    const newWeeklyCompleted = Math.min(7, user.weeklyCompletedDays + 1);

    const aiEncouragement = generateSmartEncouragement({
      selfRating,
      streakCount: newStreakCount,
      skillSlug: lesson.skillSlug,
      lessonTitle: lesson.title,
    });

    // Insert reflection
    const [createdReflection] = await db
      .insert(reflections)
      .values({
        userId: user.id,
        lessonId: lesson.id,
        skillSlug: lesson.skillSlug,
        lessonTitle: lesson.title,
        actionText,
        feelingText,
        selfRating,
        aiEncouragement,
      })
      .returning();

    // Update current lesson status to completed
    const existingProg = await db
      .select()
      .from(userLessonProgress)
      .where(
        and(
          eq(userLessonProgress.userId, user.id),
          eq(userLessonProgress.lessonId, lesson.id)
        )
      );

    if (existingProg[0]) {
      await db
        .update(userLessonProgress)
        .set({
          status: "completed",
          lastSelfRating: selfRating,
          completedAt: new Date(),
        })
        .where(eq(userLessonProgress.id, existingProg[0].id));
    } else {
      await db.insert(userLessonProgress).values({
        userId: user.id,
        lessonId: lesson.id,
        skillSlug: lesson.skillSlug,
        status: "completed",
        lastSelfRating: selfRating,
        completedAt: new Date(),
      });
    }

    // Unlock next lesson in the same skill track
    const nextOrderIndex = lesson.orderIndex + 1;
    const nextLessons = await db
      .select()
      .from(lessons)
      .where(
        and(
          eq(lessons.skillSlug, lesson.skillSlug),
          eq(lessons.orderIndex, nextOrderIndex)
        )
      );

    let unlockedNextLessonTitle: string | null = null;
    if (nextLessons[0]) {
      unlockedNextLessonTitle = nextLessons[0].title;
      const nextProg = await db
        .select()
        .from(userLessonProgress)
        .where(
          and(
            eq(userLessonProgress.userId, user.id),
            eq(userLessonProgress.lessonId, nextLessons[0].id)
          )
        );
      if (nextProg[0] && nextProg[0].status === "locked") {
        await db
          .update(userLessonProgress)
          .set({ status: "in_progress" })
          .where(eq(userLessonProgress.id, nextProg[0].id));
      }
    }

    // Practice is activity evidence, not proof of competence.
    const scoreBoost = 0;
    const userUpdate: Partial<typeof users.$inferInsert> = {
      streakCount: newStreakCount,
      longestStreak: newLongestStreak,
      weeklyCompletedDays: newWeeklyCompleted,
      daysSinceLastPractice: 0,
    };
    await db.update(users).set(userUpdate).where(eq(users.id, user.id));

    const milestoneReached =
      STREAK_MILESTONES.find((m) => m.days === newStreakCount) || null;

    const updatedState = await getFullPlatformState(user.id);

    return privateJson({
      ...updatedState,
      celebration: {
        reflection: createdReflection,
        lessonTitle: lesson.title,
        skillSlug: lesson.skillSlug,
        scoreBoost,
        newStreakCount,
        milestoneReached,
        unlockedNextLessonTitle,
      },
    });
  } catch (error) {
    console.error("Error submitting reflection:", error);
    return NextResponse.json(
      { error: "خطا در ثبت بازتاب تمرین" },
      500
    );
  }
}
