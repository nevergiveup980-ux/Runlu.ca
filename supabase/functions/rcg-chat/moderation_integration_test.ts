import postgres from "npm:postgres@3.4.7";
import {createModerationStore} from "../../../core/rcg-moderation-store.js";
import {makeModerationHandler} from "../../../core/rcg-moderation-handler.js";
Deno.test("reported message lifecycle through dedicated moderation connection",async()=>{
 const connect=(key:string,user:string)=>{const url=new URL(Deno.env.get(key)??"");if(url.hostname!=="127.0.0.1"||url.pathname!=="/rcg_test"||url.username!==user)throw Error("disposable database required");return postgres(url.toString(),{max:1,prepare:false,ssl:false});};
 const runtime=connect("RCG_CI_DATABASE_URL","rcg_ci_runtime"),moderator=connect("RCG_CI_MODERATOR_URL","rcg_ci_moderator");
 const actor="22222222-2222-4222-8222-222222222222",room="c1000000-0000-4000-8000-000000000005",a="ab".repeat(32),b="ac".repeat(32);
 try{
  const [r]=await runtime`select current_user as role`,[m]=await moderator`select current_user as role`;
  if(r.role!=="rcg_runtime"||m.role!=="rcg_moderator")throw Error("wrong roles");
  await runtime`select rcg_private.issue_identity(decode(${a},'hex'),'Same name',${"b".repeat(64)})`;
  await runtime`select rcg_private.issue_identity(decode(${b},'hex'),'Same name',${"c".repeat(64)})`;
  const [post]=await runtime`select rcg_private.publish_message(decode(${a},'hex'),${room}::uuid,'Moderation fixture',null) as id`;
  await runtime`select rcg_private.report_message(decode(${b},'hex'),${post.id}::uuid,'spam')`;
  const store=createModerationStore({query:async(statement:string,params:never[])=>await moderator.unsafe(statement,params)});
  const origin="https://pulse.example.com";
  const handler=makeModerationHandler({origin,store,verifyModerator:async(req:Request)=>req.headers.get("x-ci-access")==="moderator"?{id:actor,role:"rcg_moderator"}:null});
  const send=async(body:Record<string,unknown>,authorized=true)=>{const res=await handler(new Request(origin,{method:"POST",headers:{origin,"content-type":"application/json","x-ci-access":authorized?"moderator":"denied"},body:JSON.stringify(body)}));return {status:res.status,data:await res.json()};};
  if((await send({action:"queue"},false)).status!==403)throw Error("unauthorized queue");
  const queue=await send({action:"queue"});const report=queue.data.rows?.find((x:{message_id:string})=>x.message_id===post.id);
  if(queue.status!==200||!report||report.body!=="Moderation fixture")throw Error("queue failed");
  for(const blocked of [true,false]){
   const result=await send({action:"block",message:post.id,blocked,reason:"CI test"});
   if(result.status!==200||result.data.changed!==true)throw Error("block transition failed");
   const [status]=await runtime`select rcg_private.session_status(decode(${a},'hex')) as name,rcg_private.session_status(decode(${b},'hex')) as other`;
   if((status.name===null)!==blocked||status.other!=="Same name")throw Error("identity isolation failed");
  }
  const result=await send({action:"resolve",report:report.report_id,decision:"remove",reason:"CI removal"});
  if(result.status!==200||result.data.changed!==true)throw Error("resolve failed");
  const rows=await runtime`select * from rcg_private.read_history(${room}::uuid,null,null)`;
  const deleted=rows.find(x=>x.id===post.id);
  if(!deleted||deleted.body!==null||deleted.deleted!==true)throw Error("redaction failed");
  if((await send({action:"resolve",report:report.report_id,decision:"remove",reason:"Duplicate"})).data.changed!==false)throw Error("duplicate resolution");
 }finally{await Promise.all([runtime.end(),moderator.end()]);}
});
