import postgres from "npm:postgres@3.4.7";
import {createCapacityStore} from "../../../core/rcg-capacity-store.js";
import {makeCapacityHandler} from "../../../core/rcg-capacity-handler.js";
Deno.test("private capacity HTTP contract against disposable PostgreSQL",async()=>{
 const url=new URL(Deno.env.get("RCG_CI_PULSE_URL")??"");
 if(url.hostname!=="127.0.0.1"||url.pathname!=="/rcg_test"||url.username!=="rcg_ci_pulse")throw Error("disposable database required");
 const sql=postgres(url.toString(),{max:1,prepare:false,ssl:false});
 try{
  const [identity]=await sql`select current_user as role,current_database() as db`;
  if(identity.role!=="rcg_pulse_reader"||identity.db!=="rcg_test")throw Error("wrong database role");
  let calls=0;
  const queryCount=()=>calls;
  const store=createCapacityStore({query:async(statement:string,params:number[])=>{calls++;return await sql.unsafe(statement,params);}});
  const origin="https://pulse.example.com";
  const handler=makeCapacityHandler({origin,verifyAccess:async(req:Request)=>({privatePulse:req.headers.get("x-ci-access")==="reader",capacity:req.headers.get("x-ci-access")==="reader"}),store});
  const send=(days:number,authorized:boolean)=>handler(new Request(origin+"/capacity",{method:"POST",headers:{origin,"content-type":"application/json","x-ci-access":authorized?"reader":"denied"},body:JSON.stringify({action:"history",days})}));
  if((await send(7,false)).status!==403||queryCount()!==0)throw Error("authorization failed");
  for(const days of [7,30,90]){
   const response=await send(days,true),data=await response.json();
   if(response.status!==200||response.headers.get("cache-control")!=="no-store"||data.history.length!==1||!Number.isSafeInteger(data.snapshot.database_bytes)||data.snapshot.database_bytes<=0||data.snapshot.garden_bytes>data.snapshot.database_bytes||data.previous!==null)throw Error("invalid real snapshot");
   if(Object.keys(data.snapshot).sort().join(",")!=="database_bytes,day,garden_bytes,measured_at,messages_24h,messages_total")throw Error("unexpected response fields");
  }
  if((await send(91,true)).status!==400||queryCount()!==3)throw Error("period validation failed");
 }finally{await sql.end();}
});
