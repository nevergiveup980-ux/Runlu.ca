import {makeHandler, type ChatStore} from "./handler.ts";
const origin="https://preview.example.test";
const id="00000000-0000-4000-8000-000000000001";
function assert(ok:unknown){if(!ok)throw new Error("assertion failed");}
function fixture(){
 let hash="",body="";
 const store:ChatStore={
 async issue(h){hash=h;},
 async status(h){return h===hash?"Guest":null;},
 async revoke(h){if(h!==hash)return false;hash="";return true;},
 async history(){return body?[{id,nickname:"Guest",body,reply_to:null,created_at:"2026-12-17T00:00:00Z",deleted:false}]:[];},
 async publish(h,_room,b){if(h!==hash)throw new Error("invalid_credential");body=b;return id;},
 async react(h,_message,active){if(h!==hash)throw new Error('invalid_credential');return active;},
 async report(h){if(h!==hash)throw new Error('invalid_credential');return true;},
 async remove(h){if(h!==hash)return false;body="";return true;}
 };
 const handler=makeHandler(store,new Set([origin]),async()=>"test-only");
 const send=(data:unknown,token="",site=origin)=>handler(new Request(origin,{method:"POST",headers:{origin:site,"content-type":"application/json",authorization:"Bearer "+token},body:JSON.stringify(data)}));
 return {send};
}
Deno.test("issue, publish, history, ownership and delete",async()=>{
 const {send}=fixture();
 const issued=await send({action:"issue",nickname:"Guest"});assert(issued.status===201);
 const {token}=await issued.json();assert(/^[a-f0-9]{64}$/.test(token));
 assert((await send({action:"publish",room:id,body:"Hello"},token)).status===201);
 const history=await (await send({action:"history",room:id})).json();
 assert(history.messages[0].body==="Hello");
 assert(!("author_id" in history.messages[0]));
 assert((await send({action:"delete",message:id},"0".repeat(64))).status===404);
 assert((await send({action:"delete",message:id},token)).status===200);
});
Deno.test("reject invalid input and foreign origin",async()=>{
 const {send}=fixture();
 assert((await send({action:"history",room:id},"","https://other.example")).status===403);
 assert((await send({action:"history",room:"bad"})).status===400);
 assert((await send({action:"publish",room:id,body:"Hello"})).status===401);
 assert((await send({action:"issue",nickname:"x".repeat(41)})).status===400);
 assert((await send({action:"issue",nickname:"x".repeat(20000)})).status===413);
});

Deno.test("authenticated community actions and input rejection",async()=>{
 const {send}=fixture();
 const {token}=await (await send({action:"issue",nickname:"Guest"})).json();
 const a=await send({action:"react",message:id,active:true},token);
 assert(a.status===200 && (await a.json()).active===true);
 const b=await send({action:"react",message:id,active:false},token);
 assert(b.status===200 && (await b.json()).active===false);
 const c=await send({action:"report",message:id,reason:"spam"},token);
 assert(c.status===200 && (await c.json()).reported===true);
 assert((await send({action:"react",message:id,active:"true"},token)).status===400);
 assert((await send({action:"report",message:id,reason:"unknown"},token)).status===400);
 assert((await send({action:"report",message:id,reason:"spam"})).status===401);
 assert((await send({action:"react",message:id,active:true},"0".repeat(64))).status===401);
 assert((await send({action:"report",message:"bad",reason:"spam"},token)).status===400);
});

Deno.test("session status and idempotent revocation preserve history",async()=>{
 const {send}=fixture();
 const {token}=await (await send({action:"issue",nickname:"Guest"})).json();
 assert((await send({action:"publish",room:id,body:"Keep this"},token)).status===201);
 const status=await send({action:"status"},token);
 assert(status.status===200);
 const data=await status.json();
 assert(data.valid===true && data.nickname==="Guest");
 assert(Object.keys(data).sort().join(",")==="nickname,valid");
 assert((await send({action:"status"})).status===401);
 assert((await send({action:"revoke"},token,"https://other.example")).status===403);
 assert((await send({action:"revoke"})).status===401);
 assert((await (await send({action:"status"},"0".repeat(64))).json()).valid===false);
 assert((await send({action:"revoke"},token)).status===200);
 assert((await send({action:"revoke"},token)).status===200);
 assert((await (await send({action:"status"},token)).json()).valid===false);
 assert((await send({action:"publish",room:id,body:"Denied"},token)).status===401);
 assert((await (await send({action:"history",room:id})).json()).messages[0].body==="Keep this");
});
