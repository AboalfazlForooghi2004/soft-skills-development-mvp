import type {NextRequest} from "next/server";
import {db} from "@/db";
import {practiceAttempts,users} from "@/db/schema";
import {isDemoEnabled,demoUnavailable} from "@/lib/demo-policy";
import {currentDemoUser,privateJson,sameOrigin} from "@/lib/demo-session";
import {scenarios,evaluateChoice} from "@/lib/domain/practice";
import {eq,desc} from "drizzle-orm";
export async function GET(){
  if(!isDemoEnabled())return demoUnavailable();
  try{
    const userId=await currentDemoUser();
    if(!userId)return privateJson({error:"ابتدا وارد شوید"},401);
    const attempts=await db.select().from(practiceAttempts).where(eq(practiceAttempts.userId,userId)).orderBy(desc(practiceAttempts.createdAt)).limit(50);
    return privateJson({scenarios:scenarios.map(s=>({...s,options:s.options.map(({id,text})=>({id,text}))})),attempts});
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
    const scenario=scenarios.find(s=>s.id===body.scenarioId);
    const choice=scenario&&evaluateChoice(scenario,body.optionId);
    if(!scenario||!choice)return privateJson({error:"گزینه نامعتبر"},400);
    const [attempt]=await db.insert(practiceAttempts).values({userId,scenarioId:scenario.id,optionId:choice.id,feedback:choice.feedback,recommended:choice.recommended}).returning();
    return privateJson({attempt},201);
  }catch{return privateJson({error:"خطا در ثبت تمرین"},500);}
}
