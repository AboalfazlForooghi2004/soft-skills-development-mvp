import {draftAcademyContent} from "./academy-ai.mjs";
const topic=process.argv.slice(2).join(" ");
try{
 const draft=await draftAcademyContent({topic,accountId:process.env.CLOUDFLARE_ACCOUNT_ID,token:process.env.CLOUDFLARE_API_TOKEN,confirmFreePlan:process.env.ROOYESH_CONFIRMED_WORKERS_FREE==="yes"});
 console.log(JSON.stringify(draft,null,2));
}catch(error){console.error(error instanceof Error?error.message:"AI draft failed.");process.exitCode=1;}
