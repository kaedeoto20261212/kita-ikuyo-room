import {mkdirSync,copyFileSync,readdirSync,readFileSync,writeFileSync,rmSync} from "node:fs";
import {join} from "node:path";
rmSync("dist",{recursive:true,force:true});
mkdirSync("dist/assets",{recursive:true});
copyFileSync("index.html","dist/index.html");
const files=readdirSync("assets-b64").sort();
const parts=new Map();
for(const f of files){
 const m=f.match(/^(.*\.b64)\.part(\d+)$/);
 if(m){ if(!parts.has(m[1])) parts.set(m[1],[]); parts.get(m[1]).push(f); }
}
for(const f of files){
 if(f.endsWith(".b64")){
  const name=f.slice(0,-4);
  writeFileSync(join("dist/assets",name),Buffer.from(readFileSync(join("assets-b64",f),"utf8").trim(),"base64"));
 }
}
for(const [base,list] of parts){
 const name=base.slice(0,-4);
 const b64=list.sort().map(f=>readFileSync(join("assets-b64",f),"utf8").trim()).join("");
 writeFileSync(join("dist/assets",name),Buffer.from(b64,"base64"));
}
console.log("built dist");
