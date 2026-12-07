export const coachScenarios=[
{id:"meeting",title:"بیان نظر در جلسه",role:"همکار",opening:"فکر می‌کنم بهتر است همین روش قبلی را ادامه دهیم. پیشنهاد متفاوت تو چیست؟",followup:"می‌توانی یک مثال مشخص و قدم بعدی پیشنهاد بدهی؟",rubric:["بیان روشن دیدگاه","احترام به نظر مقابل","پیشنهاد اقدام مشخص"]},
{id:"boundary",title:"مرزبندی حرفه‌ای",role:"همکار",opening:"میشه این کار را هم تا امشب انجام بدی؟ خیلی فوریه.",followup:"اگر امروز نمی‌رسی، چه راه جایگزینی داریم؟",rubric:["بیان محدودیت","لحن محترمانه","پیشنهاد جایگزین"]},
{id:"feedback",title:"گفت‌وگو درباره بازخورد",role:"مدیر",opening:"گزارشت به اندازه کافی واضح نبود و باید بهتر شود.",followup:"برای نسخه بعدی چه تغییری پیشنهاد می‌کنی؟",rubric:["درخواست توضیح مشخص","پذیرش دیدگاه مقابل","برنامه اصلاح"]},
] as const;
export type CoachScenario=typeof coachScenarios[number];
export type CoachTurn={reply:string;feedback:string[];nextStep:string};
export type CoachMessage={role:"user"|"partner";text:string};
export function parseCoachTurn(value:unknown):CoachTurn|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 const valid=(x:unknown,n:number):x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
 if(!valid(v.reply,1200)||!valid(v.nextStep,1000)||!Array.isArray(v.feedback)||v.feedback.length<1||v.feedback.length>3||!v.feedback.every(x=>valid(x,1000)))return null;
 return {reply:v.reply.trim(),feedback:v.feedback.map(x=>x.trim()),nextStep:v.nextStep.trim()};
}
export function parseMessage(value:unknown):string|null{return typeof value==="string"&&value.trim().length>=2&&value.trim().length<=2000?value.trim():null;}
export function authoredTurn(s:CoachScenario):CoachTurn{return {reply:s.followup,feedback:s.rubric.map(r=>"در پاسخ خود بررسی کن: "+r),nextStep:"پاسخت را با توجه به معیارها بازنویسی کن."};}
