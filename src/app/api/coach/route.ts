import type {NextRequest} from "next/server";
import {db} from "@/db";
import {coachSessions,users} from "@/db/schema";
import {isDemoEnabled,demoUnavailable} from "@/lib/demo-policy";
import {currentDemoUser,privateJson,sameOrigin} from "@/lib/demo-session";
import {coachScenarios,parseMessage,type CoachMessage} from "@/lib/domain/coach";
import {coachProviderEnabled,generateCoachTurn} from "@/lib/coach-provider";
import {and,eq,desc,sql} from "drizzle-orm";
export async function GET(){
 if(!isDemoEnabled())return demoUnavailable();
 try{const id=await currentDemoUser();if(!id)return privateJson({error:"ابتدا وارد شوید"},401);
 const sessions=await db.select().from(coachSessions).where(eq(coachSessions.userId,id)).orderBy(desc(coachSessions.updatedAt)).limit(20);
 return privateJson({scenarios:coachScenarios,sessions,externalAvailable:coachProviderEnabled()});
 }catch{return privateJson({error:"خطا در دریافت تمرین"},500);}
}
export async function POST(request:NextRequest){
 if(!isDemoEnabled())return demoUnavailable();
 if(!sameOrigin(request))return privateJson({error:"درخواست نامعتبر"},403);
 try{
 const id=await currentDemoUser();if(!id)return privateJson({error:"ابتدا وارد شوید"},401);
 const body=await request.json().catch(()=>null);
 if(!body||typeof body!=="object"||Array.isArray(body))return privateJson({error:"درخواست نامعتبر"},400);
 if(body.userId!==undefined&&body.userId!==id)return privateJson({error:"دسترسی غیرمجاز"},403);
 if(body.action==="delete"){
  if(!Number.isSafeInteger(body.sessionId))return privateJson({error:"شناسه نامعتبر"},400);
  const deleted=await db.delete(coachSessions).where(and(eq(coachSessions.userId,id),eq(coachSessions.id,body.sessionId))).returning({id:coachSessions.id});
  return deleted.length?privateJson({ok:true}):privateJson({error:"تمرین یافت نشد"},404);
 }
 const [user]=await db.select().from(users).where(eq(users.id,id));
 if(!user?.onboardingCompleted||!user.assessmentCompleted)return privateJson({error:"ابتدا سطح‌سنجی را کامل کنید"},409);
 const message=parseMessage(body.message);
 const scenario=coachScenarios.find(s=>s.id===body.scenarioId);
 if(body.action!=="turn"||!message||!scenario)return privateJson({error:"پیام یا سناریو نامعتبر"},400);
 const consent=body.externalConsent===true;
 if(consent&&!coachProviderEnabled())return privateJson({error:"مدل بیرونی پیکربندی نشده است"},503);
 // Serialize writes per account. A bounded provider call is made inside this local-demo transaction.
 const result=await db.transaction(async tx=>{
  await tx.execute(sql`SELECT pg_advisory_xact_lock(21839104, ${id})`);
  let existing:typeof coachSessions.$inferSelect|undefined;
  if(body.sessionId!==undefined&&body.sessionId!==null){
   if(!Number.isSafeInteger(body.sessionId)||body.sessionId<1)return {error:"شناسه نامعتبر",status:400} as const;
   [existing]=await tx.select().from(coachSessions).where(and(eq(coachSessions.id,body.sessionId),eq(coachSessions.userId,id)));
   if(!existing||existing.scenarioId!==scenario.id)return {error:"تمرین یافت نشد",status:404} as const;
   if(body.expectedUpdatedAt!==existing.updatedAt.toISOString())return {error:"تمرین تغییر کرده؛ دوباره بارگذاری کنید",status:409} as const;
   if(existing.messages.length>=12)return {error:"حداکثر شش پاسخ در هر تمرین",status:409} as const;
  }
  const messages:CoachMessage[]=[...(existing?.messages??[{role:"partner" as const,text:scenario.opening}]),{role:"user",text:message}];
  const generated=await generateCoachTurn(scenario,messages,consent);
  messages.push({role:"partner",text:generated.turn.reply});
  const patch={messages,feedback:generated.turn,source:generated.source,updatedAt:new Date()};
  const [session]=existing?await tx.update(coachSessions).set(patch).where(and(eq(coachSessions.id,existing.id),eq(coachSessions.userId,id))).returning():await tx.insert(coachSessions).values({userId:id,scenarioId:scenario.id,...patch}).returning();
  return {session} as const;
 });
 if("error" in result)return privateJson({error:result.error},result.status);
 return privateJson(result);
 }catch{return privateJson({error:"خطا در پردازش تمرین؛ دوباره تلاش کنید یا حالت محلی را انتخاب کنید"},502);}
}
