export const challenges=[
 {id:"listen",skill:"communication",title:"یک گفت‌وگوی شنونده‌محور",task:"در یک گفت‌وگوی عادی، پیش از ارائه نظر خود، برداشتت از حرف طرف مقابل را خلاصه کن و یک سؤال روشن‌کننده بپرس.",prompt:"چه کاری انجام دادی و چه چیزی یاد گرفتی؟"},
 {id:"focus",skill:"time-focus",title:"یک بازه تمرکز",task:"یک کار مشخص انتخاب کن؛ ۲۰ دقیقه بدون جابه‌جایی بین کارها روی آن تمرکز کن و عوامل حواس‌پرتی را یادداشت کن.",prompt:"چه چیزی به تمرکزت کمک کرد؟"},
 {id:"pause",skill:"emotional-intelligence",title:"مکث قبل از پاسخ",task:"در یک موقعیت کم‌خطر که پاسخ فوری لازم نیست، چند ثانیه مکث کن و پیش از پاسخ، احساست را برای خودت نام‌گذاری کن.",prompt:"مکث چه اثری بر انتخاب پاسخ تو داشت؟"},
 {id:"team",skill:"social",title:"شفاف‌سازی همکاری",task:"با یک هم‌تیمی درباره یک مسئولیت مشترک گفت‌وگو کن و قدم بعدی و مسئول انجام آن را با توافق مشخص کنید.",prompt:"چه توافقی حاصل شد و چه ابهامی برطرف شد؟"},
 {id:"decision",skill:"thinking",title:"تصمیم با دو گزینه",task:"برای یک تصمیم روزمره کم‌ریسک دو گزینه و یک مزیت و محدودیت هر کدام را بنویس.",prompt:"چطور بین گزینه‌ها تصمیم گرفتی؟"},
] as const;
export type ChallengeStatus="started"|"completed";
export function challengeTransition(previous:ChallengeStatus|null,action:unknown):ChallengeStatus|null{
 if(previous===null&&action==="start")return "started";
 if(previous==="started"&&action==="complete")return "completed";
 return null;
}
export function parseEvidence(input:unknown):string|null{
 if(typeof input!=="string")return null;
 const value=input.trim();return value.length>=20&&value.length<=2000?value:null;
}
