import {mkdirSync,copyFileSync,readdirSync,readFileSync,writeFileSync,rmSync} from "node:fs";
import {join} from "node:path";
rmSync("dist",{recursive:true,force:true});
mkdirSync("dist/assets",{recursive:true});
copyFileSync("index.html","dist/index.html");
for(const f of readdirSync("assets-b64")){
 if(!f.endsWith(".b64")) continue;
 const name=f.slice(0,-4);
 writeFileSync(join("dist/assets",name),Buffer.from(readFileSync(join("assets-b64",f),"utf8").trim(),"base64"));
}
console.log("built dist");
