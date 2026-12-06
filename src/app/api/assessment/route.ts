import { currentDemoUser, privateJson, sameOrigin } from "@/lib/demo-session";
import { isDemoEnabled, demoUnavailable } from "@/lib/demo-policy";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { users, assessmentHistory } from "@/db/schema";
import { getFullPlatformState } from "@/lib/db-seed";
import { ASSESSMENT_QUESTIONS } from "@/lib/rooyesh-data";
import { scoreAssessment } from "@/lib/domain/assessment";
import { eq, sql } from "drizzle-orm";
export async function POST(request: NextRequest) {
  if (!isDemoEnabled()) return demoUnavailable();
  if (!sameOrigin(request)) return privateJson({error:"درخواست نامعتبر"},403);
  try {
    const userId = await currentDemoUser();
    if (!userId) return privateJson({error:"ابتدا وارد شوید"},401);
    const body = await request.json().catch(()=>null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return privateJson({error:"درخواست نامعتبر"},400);
    if (body.userId !== undefined && body.userId !== userId) return privateJson({error:"دسترسی غیرمجاز"},403);
    const result = scoreAssessment(ASSESSMENT_QUESTIONS,body.answers);
    if (!result) return privateJson({error:"پاسخ همه سوال‌ها باید معتبر باشد"},400);
    const saved = await db.transaction(async tx => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(21839102, ${userId})`);
      const [user] = await tx.select().from(users).where(eq(users.id,userId));
      if (!user?.onboardingCompleted) return false;
      const baseline = user.assessmentCompleted ? {} : {initialCommScore:result.commScore,initialTimeScore:result.timeScore,initialEqScore:result.eqScore};
      await tx.update(users).set({...result,...baseline,assessmentCompleted:true}).where(eq(users.id,userId));
      await tx.insert(assessmentHistory).values({userId,...result});
      return true;
    });
    if (!saved) return privateJson({error:"ابتدا پروفایل خود را تکمیل کنید"},409);
    return privateJson({...await getFullPlatformState(userId),assessmentResult:result});
  } catch { return privateJson({error:"خطا در ثبت نتایج آزمون"},500); }
}
