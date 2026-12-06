import { isDemoEnabled, demoUnavailable } from "@/lib/demo-policy";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, assessmentHistory } from "@/db/schema";
import { getFullPlatformState, ensureSeeded } from "@/lib/db-seed";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  if (!isDemoEnabled()) return demoUnavailable();
  try {
    await ensureSeeded();
    const body = await request.json();
    const userId = Number(body.userId);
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
    return NextResponse.json({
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
      { status: 500 }
    );
  }
}
