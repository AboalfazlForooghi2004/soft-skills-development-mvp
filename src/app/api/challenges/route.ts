import type {NextRequest} from "next/server";
import {db} from "@/db";
import {challengeEntries,users} from "@/db/schema";
import {isDemoEnabled,demoUnavailable} from "@/lib/demo-policy";
import {currentDemoUser,privateJson,sameOrigin} from "@/lib/demo-session";
import {challenges,challengeTransition,parseEvidence,type ChallengeStatus} from "@/lib/domain/challenges";
import {and,eq,sql} from "drizzle-orm";
export async function GET(){
 if(!isDemoEnabled())return demoUnavailable();
 try{const id=await currentDemoUser();if(!id)return privateJson({error:"ابتدا وارد شوید"},401);
 const entries=await db.select().from(challengeEntries).where(eq(challengeEntries.userId,id));
 return privateJson({challenges,entries});
 }catch{return privateJson({error:"خطا در دریافت چالش‌ها"},500);}
}
export async function POST(request:NextRequest){
 if(!isDemoEnabled())return demoUnavailable();
 if(!sameOrigin(request))return privateJson({error:"درخواست نامعتبر"},403);
 try{
 const id=await currentDemoUser();if(!id)return privateJson({error:"ابتدا وارد شوید"},401);
 const body=await request.json().catch(()=>null);
 if(!body||typeof body!=="object"||Array.isArray(body))return privateJson({error:"درخواست نامعتبر"},400);
 if(body.userId!==undefined&&body.userId!==id)return privateJson({error:"دسترسی غیرمجاز"},403);
 const challenge=challenges.find(c=>c.id===body.challengeId);
 if(!challenge)return privateJson({error:"چالش نامعتبر"},400);
 const result=await db.transaction(async tx=>{
  await tx.execute(sql`SELECT pg_advisory_xact_lock(21839105, ${id})`);
  const filter=and(eq(challengeEntries.userId,id),eq(challengeEntries.challengeId,challenge.id));
  const [existing]=await tx.select().from(challengeEntries).where(filter);
  if(body.action==="delete"){await tx.delete(challengeEntries).where(filter);return {deleted:true} as const;}
  const [user]=await tx.select().from(users).where(eq(users.id,id));
  if(!user?.onboardingCompleted||!user.assessmentCompleted)return {error:"ابتدا سطح‌سنجی را کامل کنید",status:409} as const;
  const next=challengeTransition((existing?.status as ChallengeStatus|undefined)??null,body.action);
  if(!next)return {error:"این تغییر وضعیت مجاز نیست",status:409} as const;
  if(next==="started"){
   const [entry]=await tx.insert(challengeEntries).values({userId:id,challengeId:challenge.id,status:next}).returning();return {entry} as const;
  }
  const evidence=parseEvidence(body.evidence);
  if(!evidence)return {error:"بازتاب تمرین باید بین ۲۰ تا ۲۰۰۰ نویسه باشد",status:400} as const;
  const [entry]=await tx.update(challengeEntries).set({status:next,evidence,completedAt:new Date()}).where(filter).returning();return {entry} as const;
 });
 if("error" in result)return privateJson({error:result.error},result.status);
 return privateJson(result);
 }catch{return privateJson({error:"خطا در ذخیره چالش"},500);}
}
