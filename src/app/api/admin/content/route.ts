import type {NextRequest} from "next/server";
import {db} from "@/db";
import {scenarioVersions} from "@/db/schema";
import {eq,and,desc,sql} from "drizzle-orm";
import {isDemoEnabled,demoUnavailable} from "@/lib/demo-policy";
import {privateJson,sameOrigin} from "@/lib/demo-session";
import {contentAdminId} from "@/lib/content-admin";
import {parseScenario,nextStatus} from "@/lib/domain/content";
export async function GET(){
 if(!isDemoEnabled())return demoUnavailable();
 try{if(!await contentAdminId())return privateJson({error:"دسترسی مدیریت لازم است"},403);
 return privateJson({versions:await db.select().from(scenarioVersions).orderBy(desc(scenarioVersions.id)).limit(200)});
 }catch{return privateJson({error:"خطا در دریافت محتوا"},500);}
}
export async function POST(request:NextRequest){
 if(!isDemoEnabled())return demoUnavailable();
 if(!sameOrigin(request))return privateJson({error:"درخواست نامعتبر"},403);
 try{
 const admin=await contentAdminId();if(!admin)return privateJson({error:"دسترسی مدیریت لازم است"},403);
 const body=await request.json().catch(()=>null);
 if(!body||typeof body!=="object"||Array.isArray(body))return privateJson({error:"درخواست نامعتبر"},400);
 const result=await db.transaction(async tx=>{
  await tx.execute(sql`SELECT pg_advisory_xact_lock(21839103)`);
  if(body.action==="create"){
   const content=parseScenario(body.content);if(!content)return {error:"محتوای سناریو نامعتبر است",status:400} as const;
   const [latest]=await tx.select().from(scenarioVersions).where(eq(scenarioVersions.scenarioId,content.id)).orderBy(desc(scenarioVersions.version)).limit(1);
   if(latest&&["draft","review"].includes(latest.status))return {error:"نسخه در حال تدوین وجود دارد",status:409} as const;
   const [row]=await tx.insert(scenarioVersions).values({scenarioId:content.id,version:(latest?.version??0)+1,status:"draft",content,changedBy:admin}).returning();
   return {row} as const;
  }
  if(!Number.isSafeInteger(body.id)||body.id<1)return {error:"شناسه نامعتبر",status:400} as const;
  const [row]=await tx.select().from(scenarioVersions).where(eq(scenarioVersions.id,body.id));
  if(!row)return {error:"نسخه یافت نشد",status:404} as const;
  if(body.expectedUpdatedAt!==row.updatedAt.toISOString())return {error:"نسخه تغییر کرده؛ دوباره بارگذاری کنید",status:409} as const;
  if(body.action==="edit"){
   const content=parseScenario(body.content);
   if(row.status!=="draft"||!content||content.id!==row.scenarioId)return {error:"فقط پیش‌نویس قابل ویرایش است",status:409} as const;
   const [updated]=await tx.update(scenarioVersions).set({content,changedBy:admin,updatedAt:new Date()}).where(eq(scenarioVersions.id,row.id)).returning();return {row:updated} as const;
  }
  const status=nextStatus(row.status,body.action);
  if(!status)return {error:"انتقال وضعیت نامعتبر",status:409} as const;
  if(status==="published")await tx.update(scenarioVersions).set({status:"archived",changedBy:admin,updatedAt:new Date()}).where(and(eq(scenarioVersions.scenarioId,row.scenarioId),eq(scenarioVersions.status,"published")));
  const [updated]=await tx.update(scenarioVersions).set({status,changedBy:admin,updatedAt:new Date()}).where(eq(scenarioVersions.id,row.id)).returning();
  return {row:updated} as const;
 });
 if("error" in result)return privateJson({error:result.error},result.status);
 return privateJson(result);
 }catch{return privateJson({error:"خطا در ذخیره محتوا"},500);}
}
