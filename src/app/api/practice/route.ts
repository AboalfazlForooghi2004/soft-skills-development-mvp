import type {NextRequest} from "next/server";
import {db} from "@/db";
import {practiceAttempts,users,scenarioVersions} from "@/db/schema";
import {isDemoEnabled,demoUnavailable} from "@/lib/demo-policy";
import {currentDemoUser,privateJson,sameOrigin} from "@/lib/demo-session";
import {evaluateChoice} from "@/lib/domain/practice";
import {eq,desc,and} from "drizzle-orm";
export async function GET(){
  if(!isDemoEnabled())return demoUnavailable();
  try{
    const userId=await currentDemoUser();
    if(!userId)return privateJson({error:"ابتدا وارد شوید"},401);
    const attempts=await db.select().from(practiceAttempts).where(eq(practiceAttempts.userId,userId)).orderBy(desc(practiceAttempts.createdAt)).limit(50);
    const published=await db.select().from(scenarioVersions).where(eq(scenarioVersions.status,"published")).orderBy(scenarioVersions.scenarioId);
    return privateJson({scenarios:published.map(({content:s,version})=>({...s,version,options:s.options.map(({id,text})=>({id,text}))})),attempts});
  }catch{return privateJson({error:"خطا در دریافت تمرین‌ها"},500);}
}
export async function POST(request:NextRequest){
  if(!isDemoEnabled())return demoUnavailable();
  if(!sameOrigin(request))return privateJson({error:"درخواست نامعتبر"},403);
  try{
    const userId=await currentDemoUser();
    if(!userId)return privateJson({error:"ابتدا وارد شوید"},401);
    const [user]=await db.select().from(users).where(eq(users.id,userId));
    if(!user?.onboardingCompleted||!user.assessmentCompleted)return privateJson({error:"ابتدا سطح‌سنجی را کامل کنید"},409);
    const body=await request.json().catch(()=>null);
    if(!body||typeof body!=="object"||Array.isArray(body))return privateJson({error:"درخواست نامعتبر"},400);
    if(body.userId!==undefined&&body.userId!==userId)return privateJson({error:"دسترسی غیرمجاز"},403);
    if(typeof body.scenarioId!=="string"||!Number.isSafeInteger(body.version))return privateJson({error:"نسخه تمرین نامعتبر"},400);
    const [revision]=await db.select().from(scenarioVersions).where(and(eq(scenarioVersions.scenarioId,body.scenarioId),eq(scenarioVersions.status,"published")));
    if(!revision||revision.version!==body.version)return privateJson({error:"محتوا تغییر کرده؛ صفحه را تازه‌سازی کنید"},409);
    const choice=evaluateChoice(revision.content,body.optionId);
    if(!choice)return privateJson({error:"گزینه نامعتبر"},400);
    const [attempt]=await db.insert(practiceAttempts).values({userId,scenarioId:revision.scenarioId,scenarioVersion:revision.version,optionId:choice.id,feedback:choice.feedback,recommended:choice.recommended}).returning();
    return privateJson({attempt},201);
  }catch{return privateJson({error:"خطا در ثبت تمرین"},500);}
}
