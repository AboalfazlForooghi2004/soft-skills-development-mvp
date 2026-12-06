import { currentDemoUser, privateJson, sameOrigin } from "@/lib/demo-session";
import { isDemoEnabled, demoUnavailable } from "@/lib/demo-policy";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { users, assessmentHistory } from "@/db/schema";
import { getFullPlatformState } from "@/lib/db-seed";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  if (!isDemoEnabled()) return demoUnavailable();
  if (!sameOrigin(request)) return privateJson({error: "درخواست نامعتبر"}, 403);
  try {
    const userId = await currentDemoUser();
    if (!userId) return privateJson({error: "ابتدا وارد شوید"}, 401);
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return privateJson({error: "درخواست نامعتبر"}, 400);
    if (body.userId !== undefined && body.userId !== userId) return privateJson({error: "دسترسی غیرمجاز"}, 403);
    const commScore = Math.min(100, Math.max(15, Number(body.commScore || 60)));
    const timeScore = Math.min(100, Math.max(15, Number(body.timeScore || 55)));
    const eqScore = Math.min(100, Math.max(15, Number(body.eqScore || 65)));

    // Recommend the skill with the highest growth potential (lowest score)
    let recommendedSkillSlug = "communication";
    if (timeScore <= commScore && timeScore <= eqScore) {
      recommendedSkillSlug = "time-focus";
    } else if (eqScore <= commScore && eqScore <= timeScore) {
      recommendedSkillSlug = "emotional-intelligence";
    }

    await db
      .update(users)
      .set({
        commScore,
        timeScore,
        eqScore,
        initialCommScore: commScore,
        initialTimeScore: timeScore,
        initialEqScore: eqScore,
        recommendedSkillSlug,
        assessmentCompleted: true,
        onboardingCompleted: true,
      })
      .where(eq(users.id, userId));

    await db.insert(assessmentHistory).values({
      userId,
      commScore,
      timeScore,
      eqScore,
      recommendedSkillSlug,
    });

    const state = await getFullPlatformState(userId);
    return privateJson({
      ...state,
      assessmentResult: {
        commScore,
        timeScore,
        eqScore,
        recommendedSkillSlug,
      },
    });
  } catch (error) {
    console.error("Error saving assessment:", error);
    return NextResponse.json(
      { error: "خطا در ثبت نتایج آزمون سطح‌سنجی" },
      500
    );
  }
}
