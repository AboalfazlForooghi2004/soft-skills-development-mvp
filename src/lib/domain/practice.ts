export type Scenario = {id:string;title:string;context:string;options:{id:string;text:string;feedback:string;recommended:boolean}[]};
export const scenarios:Scenario[]=[
{id:"boundary",title:"نه گفتن محترمانه",context:"همکارت در پایان روز کاری از تو می‌خواهد کاری خارج از مسئولیتت انجام بدهی؛ خودت موعد تحویل مهمی داری.",options:[
{id:"a",text:"قبول می‌کنم و کار خودم را عقب می‌اندازم.",feedback:"همکاری ارزشمند است، اما هزینه زمانی خودت را هم روشن کن.",recommended:false},
{id:"b",text:"الان موعد تحویل دارم؛ فردا می‌توانم برای بررسی درخواستت وقت بگذارم.",feedback:"محدودیت را روشن بیان کردی و یک گزینه جایگزین ارائه دادی.",recommended:true},
{id:"c",text:"این مشکل من نیست.",feedback:"مرز مشخص است، اما لحن ممکن است همکاری آینده را دشوار کند.",recommended:false}]},
{id:"feedback",title:"دریافت بازخورد",context:"مدیرت می‌گوید گزارش اخیرت به اندازه کافی واضح نبوده است.",options:[
{id:"a",text:"می‌پرسم کدام بخش مبهم بود و یک نمونه بهتر درخواست می‌کنم.",feedback:"درخواست مثال مشخص، بازخورد را به اقدام قابل اجرا تبدیل می‌کند.",recommended:true},
{id:"b",text:"توضیح می‌دهم که مشکل از خواننده گزارش بوده است.",feedback:"پیش از دفاع از کار، بهتر است منظور طرف مقابل را روشن کنی.",recommended:false},
{id:"c",text:"بدون سوال، کل گزارش را دوباره می‌نویسم.",feedback:"پیش از بازنویسی، معیار مورد انتظار را مشخص کن.",recommended:false}]},
{id:"priority",title:"اولویت‌بندی کارها",context:"سه درخواست فوری داری و نمی‌توانی همه را تا پایان روز تمام کنی.",options:[
{id:"a",text:"هر سه کار را همزمان شروع می‌کنم.",feedback:"تغییر مداوم تمرکز ممکن است تکمیل کارها را سخت‌تر کند.",recommended:false},
{id:"b",text:"ساده‌ترین کار را انتخاب می‌کنم و بقیه را نادیده می‌گیرم.",feedback:"سادگی به تنهایی معیار کافی برای اولویت‌بندی نیست.",recommended:false},
{id:"c",text:"اثر و موعد هر کار را بررسی می‌کنم و درباره تعارض اولویت‌ها هماهنگ می‌کنم.",feedback:"با روشن کردن اولویت و محدودیت، تصمیم قابل توضیح می‌گیری.",recommended:true}]}];
export function evaluateChoice(scenario:Scenario,optionId:unknown){return scenario.options.find(o=>o.id===optionId)??null;}
