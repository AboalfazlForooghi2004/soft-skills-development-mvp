"use client";
import {useState} from "react";
import {CheckCircle2,RotateCcw} from "lucide-react";
import {academyUnits,evaluateAcademyAnswer} from "@/lib/domain/academy";
export function AcademyCheck({unitKey,onPass}:{unitKey:string;onPass:()=>void}){
 const [choice,setChoice]=useState<number|null>(null);
 const [revealed,setRevealed]=useState(false);
 const [draft,setDraft]=useState("");
 const [submitted,setSubmitted]=useState(false);
 const unit=academyUnits[unitKey];
 if(!unit)return null;
 const result=submitted?evaluateAcademyAnswer(unitKey,choice):null;
 function submit(){const answer=evaluateAcademyAnswer(unitKey,choice);if(!answer)return;setSubmitted(true);if(answer.correct)onPass();}
 return <section className="ry-academy-check"><h3>مرور و بررسی یادگیری</h3><p>این سؤال برای مرور مفهوم درس است، نه سنجش قطعی تسلط.</p><div className="ry-quiz-question"><strong>{unit.question}</strong></div>{!revealed?<div className="ry-reveal"><label className="ry-rehearsal">پاسخ خودت را قبل از دیدن گزینه‌ها مرور کن (اختیاری)<textarea maxLength={400} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="یک پاسخ کوتاه یا دلیل انتخابت؛ بدون اطلاعات شخصی"/><small>این نوشته ارزیابی، ذخیره یا ارسال نمی‌شود و با خروج از درس پاک می‌شود.</small></label><button className="ry-primary" onClick={()=>{setRevealed(true);setDraft("");}}>نمایش گزینه‌ها</button></div>:<><fieldset disabled={submitted}><legend>یک پاسخ انتخاب کن</legend>{unit.options.map((o,i)=><label className={"ry-option "+(choice===i?"selected":"")} key={i}><input type="radio" name={"academy-"+unitKey} checked={choice===i} onChange={()=>setChoice(i)}/><span>{o}</span></label>)}</fieldset>{result?<div className="ry-feedback" role="status"><h3>{result.correct?<><CheckCircle2 size={18}/> پاسخ مناسب</>:"دوباره فکر کن"}</h3><p>{result.explanation}</p><button className="ry-text-button" onClick={()=>{setChoice(null);setSubmitted(false);setRevealed(false);setDraft("");}}><RotateCcw size={16}/> مرور دوباره</button></div>:<button className="ry-primary" disabled={choice===null} onClick={submit}>بررسی پاسخ</button>}</>}</section>
}
