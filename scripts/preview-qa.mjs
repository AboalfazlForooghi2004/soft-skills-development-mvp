// Test only the isolated static preview, with fictional data and no live AI.
import assert from "node:assert/strict";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const tools=process.env.QA_TOOLS;
if(!tools)throw Error("QA_TOOLS must point to the isolated playwright installation");
const {chromium}=await import(pathToFileURL(resolve(tools,"node_modules/playwright/index.mjs")).href);
const base="http://127.0.0.1:4173/soft-skills-development-mvp/";
const origin=new URL(base).origin;
const key="rooyesh.guest-progress.v1";
const output=resolve(process.env.QA_OUTPUT??"qa-results");
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const report=[];
async function run(name,width,fn){
 const context=await browser.newContext({viewport:{width,height:900},acceptDownloads:true,reducedMotion:"reduce"});
 const external=[],errors=[];
 await context.route("**/*",route=>{const url=new URL(route.request().url());if(["http:","https:"].includes(url.protocol)&&url.origin!==origin){external.push(url.origin);return route.abort();}return route.continue();});
 const page=await context.newPage();
 page.setDefaultTimeout(12000);
 page.on("pageerror",error=>errors.push(error.message));
 try{
  await page.goto(base,{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"ذخیره در این مرورگر",exact:true}).waitFor();
  // Confirm the real local face loaded, not just a system fallback.
  const font = await page.evaluate(async () => {
    await document.fonts.ready;
    const root = getComputedStyle(document.documentElement);
    const family = root.getPropertyValue("--font-rooyesh").trim().split(",")[0].trim();
    if (!family) return { loaded:false, family:"", applied:false };
    const faces = await document.fonts.load("400 15px " + family, "رویش مهارت‌های نرم");
    const normalize = s => s.replace(/["']/g, "").trim();
    const app = getComputedStyle(document.querySelector(".ry-app")).fontFamily.split(",")[0];
    const btn = getComputedStyle(document.querySelector(".ry-nav button")).fontFamily.split(",")[0];
    return { loaded:faces.some(f=>f.status==="loaded"&&normalize(f.family)===normalize(family)), family, applied:normalize(app)===normalize(family)&&normalize(btn)===normalize(family) };
  });
  assert.ok(font.loaded && font.applied, "Self-hosted Persian font missing or not applied: "+JSON.stringify(font));
  assert.equal(await page.locator(".ry-app").getAttribute("data-design"),"2");
  await page.screenshot({path:resolve(output,name+"-home-v2.png"),fullPage:true});
  await fn(page,context);
  assert.deepEqual(external,[],"Unexpected external requests");
  assert.deepEqual(errors,[],"Browser JavaScript errors");
  await page.screenshot({path:resolve(output,name+".png"),fullPage:true});
  report.push({name,width,status:"passed"});
 }catch(e){
  report.push({name,width,status:"failed",error:String(e).slice(0,2000),external,errors});
  await page.screenshot({path:resolve(output,name+"-failure.png"),fullPage:true}).catch(()=>{});
 }finally{await context.close();await writeFile(resolve(output,"report.json"),JSON.stringify(report,null,2));}
}
const nav=(p,name)=>p.getByRole("navigation",{name:"منوی اصلی"}).getByRole("button",{name,exact:true});
const button=(p,name)=>p.getByRole("button",{name,exact:true});
const saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
async function assess(p,index){
 const scope=p.locator(".ry-dna-form");
 for(let step=0;step<3;step++){
  await scope.locator("fieldset").first().waitFor();
  for(let i=0;i<3;i++)await scope.locator("fieldset").nth(i).getByRole("radio").nth(index).check();
  await button(p,step===2?"مشاهده نتیجه":"مرحله بعد").click();
 }
 await p.getByRole("heading",{name:"خلاصه خودارزیابی"}).waitFor();
}
try{
 await run("desktop-journey",1280,async(p)=>{
  assert.equal(await saved(p),null,"Guest data stored without opt-in");
  await button(p,"شروع اولین تمرین").click();
  await p.getByRole("heading",{name:"مرزبندی زیر فشار",exact:true}).waitFor();
  await p.screenshot({path:resolve(output,"v2-practice.png"),fullPage:true});
  await p.getByRole("button",{name:/^نقش‌آفرینی AI/}).click();
  await p.getByText(/مکالمه زنده فقط در محیط تست محلی/).waitFor();
  await p.getByRole("button",{name:/^پاسخ آزاد/}).click();
  for(let i=0;i<3;i++){const free=p.locator(".ry-free-rehearsal");assert.equal(await free.getByRole("radio").count(),0);await free.locator("textarea").first().fill("پاسخ فرضی برای تمرین خصوصی شماره "+i);await button(p,"مرور پاسخ من").click();await free.getByText("دیدن یک نمونه پاسخ و دلیل آن",{exact:true}).click();await free.locator("textarea").fill("پاسخ اصلاح شده فرضی برای تمرین "+i);await button(p,i===2?"پایان تمرین آزاد":"تمرین بعدی").click();}
  await p.getByRole("heading",{name:"تمرین پاسخ آزاد کامل شد"}).waitFor();
  assert.equal(await saved(p),null);
  await nav(p,"داشبورد").click();
  await nav(p,"مهارت‌های من").click();
  await button(p,"شروع خودارزیابی").click();await assess(p,2);
  assert.equal(await p.locator(".ry-dna-action-grid article").count(),3);
  await button(p,"شروع تمرین مدیریت زمان و تمرکز").click();
  await p.getByRole("heading",{name:"مذاکره بر سر اولویت‌ها",exact:true}).waitFor();
  await nav(p,"کشف مهارت‌ها").click();
  assert.equal(await p.getByRole("heading",{name:"در مسیر توسعه"}).count(),0);
  await p.locator(".ry-library-problems button").first().click();
  await p.getByRole("heading",{name:"مرزبندی زیر فشار",exact:true}).waitFor();
  await nav(p,"آکادمی").click();
  await p.screenshot({path:resolve(output,"v2-academy.png"),fullPage:true});
  const quiz=p.locator(".ry-lesson-detail .ry-academy-check");
  assert.equal(await quiz.getByRole("radio").count(),0);
  await button(p,"نمایش گزینه‌ها").click();
  await quiz.getByRole("radio").nth(1).check();
  await button(p,"بررسی پاسخ").click();await button(p,"درس را تکمیل کردم").click();
  await p.locator(".ry-lesson-footer").getByRole("button",{name:"تکمیل شده"}).waitFor();
  await nav(p,"مسیر رشد من").click();
  await p.locator(".ry-goal select").selectOption("focus");
  await button(p,"شروع برنامه این هفته").click();
  await p.locator(".ry-week-next").getByRole("heading",{name:"یادگیری یا مرور"}).waitFor();
  await p.locator(".ry-journal-task").nth(0).getByRole("checkbox").check();
  await p.locator(".ry-week-next").getByRole("heading",{name:"تمرین شبیه‌سازی‌شده"}).waitFor();
  await p.locator(".ry-journal-task").nth(1).getByRole("button",{name:"رفتن به فعالیت"}).click();
  await p.getByRole("heading",{name:"مذاکره بر سر اولویت‌ها",exact:true}).waitFor();
  await p.getByRole("button",{name:/^تمرین هدایت‌شده/}).click();
  for(let i=0;i<3;i++){assert.equal(await p.locator(".ry-scenario fieldset input[type=radio]").count(),0);await button(p,"مشاهده پاسخ‌های پیشنهادی").click();await p.locator(".ry-scenario fieldset").getByRole("radio").first().check();await button(p,"ادامه مکالمه").click();}
  await p.getByRole("heading",{name:"مکالمه کامل شد"}).waitFor();
  await nav(p,"مسیر رشد من").click();
  await p.locator(".ry-journal-task").nth(2).getByRole("checkbox").check();
  await p.locator(".ry-journal-review select").first().selectOption("no-opportunity");
  assert.equal(await p.locator(".ry-journal-task").nth(2).getByRole("checkbox").isChecked(),false);
  assert.equal(await p.locator(".ry-journal-task").nth(2).getByRole("checkbox").isDisabled(),true);
  await p.locator(".ry-journal-review textarea").fill("SYNTHETIC-NOTE-PRIVATE");
  assert.equal(await saved(p),null,"Storage should still be opt-in");
  await button(p,"حریم خصوصی و داده‌های من").click();
  assert.equal(await p.locator("#storage-details").isVisible(),true);
  await button(p,"بستن جزئیات").click();
  assert.equal(await p.locator("#storage-details").isVisible(),false);
  await button(p,"ذخیره در این مرورگر").click();
  const state=await saved(p);
  assert.ok(state.completed.includes("communication:1"));
  assert.ok(state.practiced.includes("lab-priority-v1"));
  assert.ok(state.practiced.includes("lab-boundary-v1"));
  assert.ok(!JSON.stringify(state).includes("پاسخ فرضی")&&!JSON.stringify(state).includes("پاسخ اصلاح شده"));
  assert.equal(state.goal,"focus");
  assert.equal(state.journal[0].outcome,"no-opportunity");
  assert.ok(!JSON.stringify(state).includes("SYNTHETIC-NOTE-PRIVATE"));
  assert.ok(!Object.hasOwn(state,"dna"));
  const download= p.waitForEvent("download");
  await button(p,"خروجی JSON سوابق").click();
  const file=await download;
  const raw=await readFile(await file.path(),"utf8");
  assert.equal(JSON.parse(raw).kind,"rooyesh-growth-journal");assert.ok(!raw.includes("SYNTHETIC-NOTE-PRIVATE"));
  await button(p,"تحلیل رشد").click();
  await p.getByText("مقایسه اختیاری خودارزیابی Skill DNA",{exact:true}).click();
  await button(p,"ثبت خط پایه این نشست").click();
  await button(p,"رفتن به ارزیابی دوباره").click();await button(p,"ارزیابی دوباره").click();await assess(p,1);
  await nav(p,"مسیر رشد من").click();
  await p.locator(".ry-analytics-comparison article").first().waitFor();
  assert.equal(await p.locator(".ry-analytics-comparison article").count(),3);
  await p.reload({waitUntil:"networkidle"});
  await nav(p,"مسیر رشد من").click();
  await p.locator(".ry-journal-task").first().waitFor();
  assert.equal(await p.locator(".ry-journal-review textarea").inputValue(),"");
  await button(p,"تحلیل رشد").click();await p.getByText("مقایسه اختیاری خودارزیابی Skill DNA",{exact:true}).click();assert.equal(await button(p,"ثبت خط پایه این نشست").isDisabled(),true);
  await button(p,"پاک کردن پیشرفت").click();await button(p,"بله، پاک شود").click();assert.equal(await saved(p),null);
  await p.reload({waitUntil:"networkidle"});await nav(p,"مسیر رشد من").click();await button(p,"شروع برنامه این هفته").waitFor();
 });
 for(const width of [320,375,768]){
  await run("mobile-"+width,width,async(p)=>{
   const checkWidth=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Horizontal page overflow");
   await checkWidth();
   await nav(p,"مسیر رشد من").click();await button(p,"شروع برنامه این هفته").click();await checkWidth();
   await button(p,"تحلیل رشد").click();await button(p,"۱۲ هفته").click();await p.locator(".ry-analytics-week").last().waitFor();assert.equal(await p.locator(".ry-analytics-week").count(),12);await checkWidth();
   await nav(p,"تمرینگاه").click();await p.locator(".ry-simulation").waitFor();await checkWidth();
  });
 }
 await run("keyboard",1280,async(p)=>{
  await p.keyboard.press("Tab");
  assert.equal(await p.evaluate(()=>document.activeElement?.getAttribute("href")),"#main-content");
  await p.keyboard.press("Enter");
  assert.equal(await p.evaluate(()=>document.activeElement?.id),"main-content");
  assert.equal(await p.locator("html").getAttribute("lang"),"fa");
  assert.equal(await p.locator("html").getAttribute("dir"),"rtl");
 });
 await run("blocked-storage",1280,async(p)=>{
  await p.addInitScript(()=>{for(const name of ["getItem","setItem","removeItem"]){Object.defineProperty(Storage.prototype,name,{value:()=>{throw new DOMException("Blocked","SecurityError");},configurable:true});}});
  await p.reload({waitUntil:"networkidle"});
  await p.getByText("ذخیره در این مرورگر در دسترس نیست؛ پیشرفت فقط تا پایان این نشست حفظ می‌شود.",{exact:true}).waitFor();
  await nav(p,"مسیر رشد من").click();await button(p,"شروع برنامه این هفته").click();
  await button(p,"پاک کردن پیشرفت").click();await button(p,"بله، پاک شود").click();await button(p,"شروع برنامه این هفته").waitFor();
  await p.getByText(/حذف داده ذخیره‌شده موفق نبود/).waitFor();
 });
}finally{await browser.close();}
console.log(JSON.stringify(report,null,2));
if(report.some(x=>x.status!=="passed")||report.length!==6)process.exitCode=1;
