import postgres from "npm:postgres@3.4.7";
import {createMaintenanceRunner} from "../../../core/rcg-maintenance.js";
Deno.test("maintenance runner uses restricted disposable database login",async()=>{
 const url=new URL(Deno.env.get("RCG_CI_MAINTENANCE_URL")||"");
 if(url.hostname!=="127.0.0.1"||url.pathname!=="/rcg_test"||url.username!=="rcg_ci_maintenance")throw Error("unsafe fixture");
 const sql=postgres(url.toString(),{max:1,prepare:false});
 try{
  const [identity]=await sql`select current_database() as db,current_user as role`;
  if(identity.db!=="rcg_test"||identity.role!=="rcg_quota_maintenance")throw Error("wrong role");
  const logs:Record<string,unknown>[]=[];
  const run=createMaintenanceRunner({runCleanup:async()=>{
   const [row]=await sql`select rcg_private.cleanup_issuance_quota() as count`;
   return row.count;
  },audit:async (entry:Record<string,unknown>)=>{logs.push(entry);}});
  const first=await run();
  if(first.outcome!=="success"||first.deleted!==2||logs.length!==1)throw Error("cleanup mismatch");
  const second=await run();
  if(second.outcome!=="success"||second.deleted!==0)throw Error("repeat mismatch");
  let denied=false;
  try{await sql`select body from rcg_private.rcg_messages limit 1`;}catch(e){denied=(e as {code?:string}).code==="42501";}
  if(!denied)throw Error("message access not denied");
 }finally{await sql.end();}
});
