"use client";
import {useState} from "react";
import {CheckCircle2,RotateCcw} from "lucide-react";
import {academyUnits,evaluateAcademyAnswer} from "@/lib/domain/academy";
export function AcademyCheck({unitKey,onPass}:{unitKey:string;onPass:()=>void}){
 const [choice,setChoice]=useState<number|null>(null);
 const [submitted,setSubmitted]=useState(false);
 const unit=academyUnits[unitKey];
 if(!unit)return null;
 const result=submitted?evaluateAcademyAnswer(unitKey,choice):null;
 function submit(){const answer=evaluateAcademyAnswer(unitKey,choice);if(!answer)return;setSubmitted(true);if(answer.correct)onPass();}
 return <section className="ry-academy-check"><h3>مرور و بررسی یادگیری</h3><p>این سؤال برای مرور مفهوم درس است، نه سنجش قطعی تسلط.</p><fieldset disabled={submitted}><legend>{unit.question}</legend>{unit.options.map((o,i)=><label className={"ry-option "+(choice===i?"selected":"")} key={i}><input type="radio" name={"academy-"+unitKey} checked={choice===i} onChange={()=>setChoice(i)}/><span>{o}</span></label>)}</fieldset>{result?<div className="ry-feedback" role="status"><h3>{result.correct?<><CheckCircle2 size={18}/> پاسخ مناسب</>:"دوباره فکر کن"}</h3><p>{result.explanation}</p><button className="ry-text-button" onClick={()=>{setChoice(null);setSubmitted(false);}}><RotateCcw size={16}/> مرور دوباره</button></div>:<button className="ry-primary" disabled={choice===null} onClick={submit}>بررسی پاسخ</button>}</section>
}
