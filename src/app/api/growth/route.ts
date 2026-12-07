import {db} from "@/db";
import {assessmentHistory,lessons,userLessonProgress,reflections,practiceAttempts,coachSessions,challengeEntries} from "@/db/schema";
import {isDemoEnabled,demoUnavailable} from "@/lib/demo-policy";
import {currentDemoUser,privateJson} from "@/lib/demo-session";
import {buildSkillProfile,countRecentDays} from "@/lib/domain/growth-analytics";
import {calendarDay} from "@/lib/domain/activity";
import {eq,asc,count,and} from "drizzle-orm";
export async function GET(){
 if(!isDemoEnabled())return demoUnavailable();
 try{
 const id=await currentDemoUser();if(!id)return privateJson({error:"ابتدا وارد شوید"},401);
 const result=await db.transaction(async tx=>{
 const history=await tx.select({createdAt:assessmentHistory.createdAt,commScore:assessmentHistory.commScore,timeScore:assessmentHistory.timeScore,eqScore:assessmentHistory.eqScore}).from(assessmentHistory).where(eq(assessmentHistory.userId,id)).orderBy(asc(assessmentHistory.createdAt),asc(assessmentHistory.id));
 const catalog=await tx.select({id:lessons.id,skillSlug:lessons.skillSlug}).from(lessons);
 const progress=await tx.select({lessonId:userLessonProgress.lessonId,status:userLessonProgress.status}).from(userLessonProgress).where(eq(userLessonProgress.userId,id));
 const journal=await tx.select({skillSlug:reflections.skillSlug,createdAt:reflections.createdAt}).from(reflections).where(eq(reflections.userId,id));
 const [practice]=await tx.select({total:count()}).from(practiceAttempts).where(eq(practiceAttempts.userId,id));
 const [coach]=await tx.select({total:count()}).from(coachSessions).where(eq(coachSessions.userId,id));
 const [challenge]=await tx.select({total:count()}).from(challengeEntries).where(and(eq(challengeEntries.userId,id),eq(challengeEntries.status,"completed")));
 return {skills:buildSkillProfile({assessments:history,lessons:catalog,progress,reflections:journal}),history:history.slice(-30),
  totalAssessments:history.length,reflectionDays30:countRecentDays(journal.map(r=>calendarDay(r.createdAt)),calendarDay(new Date()),30),
  reflections:journal.length,practiceAttempts:practice.total,coachConversations:coach.total,completedChallenges:challenge.total};
 },{isolationLevel:"repeatable read",accessMode:"read only"});
 return privateJson(result);
 }catch{return privateJson({error:"خطا در دریافت گزارش رشد"},500);}
}
