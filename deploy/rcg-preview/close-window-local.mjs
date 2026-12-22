// Independent local-only deadman rehearsal. No Cloudflare client or credentials; not deployed.
import {readFileSync,writeFileSync,renameSync} from "node:fs";
import {configuredWindow} from "../../core/rcg-d1-write-window.mjs";
export function closeExpired(config,now=Date.now()){
 if(config?.mode!=="isolated-local-test")throw Error("not_isolated_local_test");
 if(config.RCG_PREVIEW_ACTIVE==="false"&&config.RCG_ENABLE_WRITES==="false")return config;
 if(config.RCG_PREVIEW_ACTIVE==="true"&&config.RCG_ENABLE_WRITES==="true"&&configuredWindow(config,now))return config;
 return {...config,RCG_PREVIEW_ACTIVE:"false",RCG_ENABLE_WRITES:"false"};
}
if(process.argv[1]?.endsWith("/close-window-local.mjs")&&(process.argv.length===3||process.argv.length===4&&process.argv[3]==="--wait")){
 const file=process.argv[2];
 do{
  const config=JSON.parse(readFileSync(file,"utf8")),next=closeExpired(config);
  if(next!==config){
   const tmp=file+".closing-"+process.pid;writeFileSync(tmp,JSON.stringify(next),{flag:"wx",mode:0o600});renameSync(tmp,file);
  }
  const final=JSON.parse(readFileSync(file,"utf8"));
  if(final.RCG_PREVIEW_ACTIVE==="false"&&final.RCG_ENABLE_WRITES==="false"||process.argv[3]!=="--wait"){
   console.log(JSON.stringify({mode:final.mode,active:final.RCG_PREVIEW_ACTIVE,writes:final.RCG_ENABLE_WRITES}));break;
  }
  // Independent process re-reads the absolute clock; a wake after sleep closes, not extends.
  await new Promise(resolve=>setTimeout(resolve,100));
 }while(true);
}
