// Run locally. Never commit the output or put invitation codes in URLs.
import {randomBytes,createHash} from "node:crypto";
import {writeFileSync} from "node:fs";
const codes=Array.from({length:5},()=> "ry_"+randomBytes(24).toString("base64url"));
const config={expires:Date.now()+7*86400000,hashes:codes.map(c=>createHash("sha256").update(c).digest("hex"))};
writeFileSync("rooyesh-pilot-codes.txt",codes.join("\n")+"\n",{flag:"wx",mode:0o600});
writeFileSync("rooyesh-pilot-config.json",JSON.stringify(config),{flag:"wx",mode:0o600});
console.log("Created two local files. Store config as ROOYESH_PILOT_CONFIG GitHub secret; share individual codes privately.");
