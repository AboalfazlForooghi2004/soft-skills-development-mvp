import type {Simulation} from "./simulation";

// Authored examples and self-review prompts, not automated evaluation of text.
type StageSpec={exampleId:string;focus:string;checks:readonly string[];setup?:string};
const stages:Record<string,readonly StageSpec[]>={
 "lab-boundary-v1":[
 {exampleId:"a",focus:"مرز محترمانه و شناخت نیاز",checks:["موعد کار خودم را روشن بیان کردم؟","پیش از تعهد، درباره بخش فوری پرسیدم؟"]},
 {exampleId:"a",focus:"پیشنهاد واقع‌بینانه",setup:"فرض کن فقط پس از بررسی ظرفیت، فردا صبح زمان محدودی داری.",checks:["کمک را به ظرفیت واقعی محدود کردم؟","بدون وعده اضافی، دامنه کار را روشن کردم؟"]},
 {exampleId:"b",focus:"توافق قابل پیگیری",setup:"فرض کن طرف مقابل پذیرفته قالب را امشب بفرستد و تو فردا صبح فرصت بررسی داری.",checks:["زمان و مسئولیت هر طرف روشن است؟","راه اطلاع‌رسانی در صورت تغییر را گفتم؟"]}],
 "lab-feedback-v1":[
 {exampleId:"b",focus:"دریافت بازخورد بدون دفاع فوری",checks:["از مدیر مثال مشخص خواستم؟","پیش از شناخت مسئله قول بازنویسی ندادم؟"]},
 {exampleId:"a",focus:"شناخت معیار اصلاح",setup:"فرض کن مدیر گفته بخش نتیجه برای تصمیم‌گیری کافی نیست.",checks:["معیار تصمیم را مشخص کردم؟","اصلاح را به داده موجود و نیاز واقعی محدود کردم؟"]},
 {exampleId:"c",focus:"قدم بعدی قابل پیگیری",setup:"فرض کن درباره بخش نیازمند اصلاح به توافق رسیده‌اید.",checks:["خروجی و موعد واقع‌بینانه گفتم؟","نقطه بازبینی مشخص است؟"]}],
 "lab-priority-v1":[
 {exampleId:"a",focus:"شفاف‌سازی ظرفیت",checks:["ظرفیت واقعی امروز را گفتم؟","از سرپرست درباره اثر و موعد کارها پرسیدم؟"]},
 {exampleId:"b",focus:"مذاکره درباره دامنه و زمان",setup:"فرض کن کار مشتری موعد قطعی دارد و دامنه دو کار دیگر قابل مذاکره است.",checks:["اولویت قطعی را رعایت کردم؟","برای سایر کارها دامنه یا موعد جایگزین پیشنهاد دادم؟"]},
 {exampleId:"a",focus:"هماهنگی تیم",checks:["اولویت، مسئول و موعد را مشخص کردم؟","روش اعلام مانع را گفتم؟"]}],
 "business-sales-v1":[
 {exampleId:"a",focus:"کشف مسئله مشتری",checks:["قبل از قیمت، مسئله مشتری را پرسیدم؟","معیار ارزش را روشن کردم؟"]},
 {exampleId:"b",focus:"کاهش ریسک خرید",setup:"فرض کن مشتری اتلاف زمان در گزارش‌گیری را مطرح کرده است.",checks:["آزمایش محدود و سنجه قابل مشاهده پیشنهاد دادم؟","بدون داده، نتیجه قطعی تضمین نکردم؟"]},
 {exampleId:"c",focus:"قدم بعدی متناسب با آمادگی",checks:["دامنه و معیار موفقیت مشخص است؟","بدون فشار برای خرید کامل، قدم بعدی پیشنهاد دادم؟"]}],
 "business-negotiation-v1":[
 {exampleId:"b",focus:"شناخت دامنه قبل از تعهد",checks:["خروجی و دسترسی لازم را پرسیدم؟","قبل از برآورد، تحویل سه‌روزه را تضمین نکردم؟"]},
 {exampleId:"a",focus:"مرحله‌بندی همکاری",checks:["خروجی مرحله کوچک قابل ارزیابی است؟","ریسک دو طرف را در نظر گرفتم؟"]},
 {exampleId:"c",focus:"توافق روشن پیش از شروع",setup:"فرض کن کارفرما با اجرای یک مرحله محدود موافق است.",checks:["موعد، خروجی و معیار پذیرش را آوردم؟","شرایط پرداخت و دسترسی مشخص است؟"]}],
 "business-interview-v1":[
 {exampleId:"c",focus:"بیان تجربه با شواهد",checks:["موقعیت، وظیفه و اقدام خودم را توضیح دادم؟","نتیجه واقعی یا محدودیت اطلاعات را روشن کردم؟"]},
 {exampleId:"a",focus:"صداقت درباره نتیجه",checks:["شاهد واقعی معرفی کردم؟","از ساختن عدد یا دستاورد خودداری کردم؟"]},
 {exampleId:"b",focus:"شناخت نقش و قدم بعدی",checks:["معیار موفقیت نقش را پرسیدم؟","نتیجه استخدام را پیش‌فرض نگرفتم؟"]}],
 "business-leadership-v1":[
 {exampleId:"b",focus:"رفتار مشاهده‌شده، نه شخصیت",checks:["رفتار و اثر آن را مشخص کردم؟","بدون سرزنش شخصیت، علت مانع را پرسیدم؟"]},
 {exampleId:"c",focus:"توافق درباره اولویت و حمایت",setup:"فرض کن عضو تیم توضیح داده درخواست‌های دیگری بدون هماهنگی اضافه شده‌اند.",checks:["اولویت و ظرفیت را مشترک بررسی کردم؟","راه هماهنگی درخواست جدید را روشن کردم؟"]},
 {exampleId:"a",focus:"مرور منصفانه تغییر",checks:["خروجی و موعد قابل مشاهده مشخص است؟","حمایت و زمان بازبینی توافقی را در نظر گرفتم؟"]}]
};
export function rehearsalStage(sim:Simulation,turn:number){
 if(!Number.isInteger(turn)||turn<0)return null;
 const spec=stages[sim.id]?.[turn],question=sim.turns[turn];
 const example=question?.options.find(o=>o.id===spec?.exampleId);
 if(!spec||!question||!example)return null;
 return {prompt:question.prompt,focus:spec.focus,checks:spec.checks,setup:spec.setup??"",example:example.text,explanation:example.feedback};
}
export function validRehearsalAnswer(value:unknown):value is string{
 return typeof value==="string"&&value.trim().length>=10&&value.length<=500;
}
export function canFinishRehearsalStage(original:unknown,revision:unknown,keepOriginal:boolean){
 return validRehearsalAnswer(original)&&(keepOriginal||validRehearsalAnswer(revision));
}
