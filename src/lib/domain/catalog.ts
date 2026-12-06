export const skillCategories = [
  {id:"communication",title:"مهارت‌های ارتباطی",description:"بیان شفاف، گوش دادن، مذاکره و قاطعیت",tracks:["communication"]},
  {id:"emotions",title:"هوش هیجانی",description:"خودآگاهی، همدلی و تنظیم هیجان",tracks:["emotional-intelligence"]},
  {id:"self-management",title:"مدیریت فردی",description:"مدیریت زمان، تمرکز و هدف‌گذاری",tracks:["time-focus"]},
  {id:"social",title:"مهارت‌های اجتماعی",description:"کار تیمی، شبکه‌سازی و اعتمادسازی",tracks:[]},
  {id:"thinking",title:"مهارت‌های شناختی",description:"تفکر انتقادی، حل مسئله و تصمیم‌گیری",tracks:[]},
  {id:"leadership",title:"رهبری و مدیریت",description:"بازخورد، مدیریت تعارض و تفویض اختیار",tracks:[]},
  {id:"career",title:"مهارت‌های حرفه‌ای",description:"مصاحبه، ارائه و رفتار سازمانی",tracks:[]},
  {id:"growth",title:"رشد فردی",description:"تاب‌آوری، سازگاری و اعتمادبه‌نفس",tracks:[]},
] as const;
export function normalizeSearch(value:string) {
  return value.normalize("NFKC").replace(/ي|ى/g,"ی").replace(/ك/g,"ک").replace(/[\u200c\u200d]/g," ").replace(/\s+/g," ").trim().toLowerCase();
}
