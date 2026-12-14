"use client";
import {useEffect,useState} from "react";
import {GUEST_PROGRESS_KEY,decodeGuestProgress,emptyGuestProgress,clearGuestStorage,type GuestCatalog,type GuestProgress} from "@/lib/domain/guest-progress";
export function useGuestProgress(catalog:GuestCatalog){
 const [state,setState]=useState<GuestProgress>(emptyGuestProgress);
 const [ready,setReady]=useState(false);
 const [remember,setRemember]=useState(false);
 const [warning,setWarning]=useState("");
 useEffect(()=>{
  try{
   const raw=window.localStorage.getItem(GUEST_PROGRESS_KEY);
   const saved=decodeGuestProgress(raw,catalog);
   if(saved){setState(saved);setRemember(true);}
   else if(raw!==null)setWarning("داده ذخیره‌شده قابل بازیابی نیست؛ می‌توانی آن را پاک کنی یا ذخیره جدید بسازی.");
  }catch{setWarning("ذخیره در این مرورگر در دسترس نیست؛ پیشرفت فقط تا پایان این نشست حفظ می‌شود.");}
  setReady(true);
 },[catalog]);
 function save(next:GuestProgress){
  if(!ready)return;
  setState(next);
  if(remember){
   try{window.localStorage.setItem(GUEST_PROGRESS_KEY,JSON.stringify(next));setWarning("");}
   catch{setWarning("ذخیره آخرین تغییرات موفق نبود؛ ممکن است پس از تازه‌سازی از دست بروند.");}
  }
 }
 function enable(){
  if(!ready)return;
  try{window.localStorage.setItem(GUEST_PROGRESS_KEY,JSON.stringify(state));setRemember(true);setWarning("");}
  catch{setWarning("ذخیره در این مرورگر امکان‌پذیر نیست.");}
 }
 function clear(){
  if(!ready)return;
  // Clear session memory even if browser storage is blocked; do not claim disk deletion.
  const cleared=clearGuestStorage({removeItem:key=>window.localStorage.removeItem(key)});
  setRemember(cleared.remember);setState(cleared.state);
  setWarning(cleared.removed?"":"پیشرفت این نشست پاک شد، اما حذف داده ذخیره‌شده موفق نبود؛ از تنظیمات مرورگر داده سایت را پاک کن. ممکن است بعد از تازه‌سازی بازگردد.");
 }
 return {state,ready,remember,warning,save,enable,clear};
}
