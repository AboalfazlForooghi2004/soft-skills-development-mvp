"use client";
import {useState} from "react";
import {GrowthPlan} from "@/components/GrowthPlan";
import {GrowthAnalytics} from "@/components/GrowthAnalytics";
import {ChallengesView} from "@/components/ChallengesView";
import type {PlatformFullState} from "@/components/RooyeshPlatformClient";
import type {Track} from "@/lib/domain/learning-plan";
export function GrowthExperience(props:{state:PlatformFullState;onUpdated:(s:PlatformFullState)=>void;onOpen:(track:Track,id:number)=>void}){
 const [tab,setTab]=useState<"plan"|"analytics"|"challenges">("plan");
 return <div className="space-y-5"><nav aria-label="بخش رشد" className="flex flex-wrap gap-2">{([["plan","مسیر من"],["analytics","گزارش رشد"],["challenges","چالش‌های واقعی"]] as const).map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)} className={`rounded-xl border px-4 py-2 text-sm ${tab===id?"bg-[#146C54] text-white":"bg-white"}`}>{label}</button>)}</nav>
 {tab==="plan"?<GrowthPlan {...props}/>:tab==="analytics"?<GrowthAnalytics/>:<ChallengesView enabled={props.state.user.assessmentCompleted}/>}</div>;
}
