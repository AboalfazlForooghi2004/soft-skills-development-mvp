import { cp, mkdir, writeFile, rm, stat } from "node:fs/promises";
import { resolve, relative, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
if (!process.argv[2]) throw new Error("Specify a new, empty staging directory outside the repository");
const target = resolve(process.argv[2]);
const rel = relative(root, target);
if (!rel || (!rel.startsWith(".."+(process.platform==="win32"?"\\":"/")) && rel !== ".." && !isAbsolute(rel))) throw new Error("Staging directory must be outside the repository");
if (await stat(target).then(()=>true,()=>false)) throw new Error("Staging directory must not already exist");
await mkdir(target,{recursive:true});
for (const name of ["package.json","tsconfig.json","postcss.config.mjs","src"]) await cp(join(root,name),join(target,name),{recursive:true});
try { await cp(join(root,"package-lock.json"),join(target,"package-lock.json")); } catch (e) { if(e.code!=="ENOENT") throw e; }
await rm(join(target,"src/app/api"),{recursive:true,force:true});
await rm(join(target,"src/app/admin"),{recursive:true,force:true});
await writeFile(join(target,"src/app/page.tsx"),'import { PublicPreview } from "@/components/PublicPreview";\nexport default function HomePage(){ return <PublicPreview />; }\n');
await writeFile(join(target,"next.config.ts"),'import type { NextConfig } from "next";\nconst config: NextConfig = { output: "export", basePath: "/soft-skills-development-mvp", trailingSlash: true, images: { unoptimized: true } };\nexport default config;\n');
console.log("Prepared static preview without API routes, admin pages, or environment credentials.");
