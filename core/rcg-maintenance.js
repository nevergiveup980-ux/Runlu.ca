// Server-side candidate. No scheduler or credentials.
export function createMaintenanceRunner({runCleanup,audit,now=()=>new Date()}){
 if(typeof runCleanup!=="function"||typeof audit!=="function")throw new Error("invalid_config");
 let running=false;
 return async function run(){
  if(running)return {outcome:"busy"};
  running=true;
  const started=now().toISOString();
  let result;
  try{
   try{
    const count=await runCleanup();
    if(count===-1)result={outcome:"busy"};
    else{if(!Number.isInteger(count)||count<0||count>1000)throw Error("invalid_count");
    result={outcome:"success",deleted:count,backlog:count===1000};}
   }catch{result={outcome:"failed",category:"cleanup_failed"};}
   try{await audit({started,finished:now().toISOString(),...result});}
   catch{return {...result,auditFailed:true};}
   return result;
  }finally{running=false;}
 };
}
