const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const origin="https://pulse.example.com";
const load=()=>import("data:text/javascript;base64,"+Buffer.from(fs.readFileSync("core/rcg-capacity-handler.js")).toString("base64"));
const request=(body,headers={},method="POST")=>new Request(origin+"/capacity",{method,headers:{origin,"content-type":"application/json",...headers},...(method==="POST"?{body:JSON.stringify(body)}:{})});
const row={day:"2026-12-20",measured_at:"2026-12-20T12:00:00Z",database_bytes:"40000000",garden_bytes:"2000",messages_total:"12",messages_24h:"2",body:"private",token_hash:"secret"};
test("denies unauthorized and foreign-origin requests before database access",async()=>{
 const {makeCapacityHandler}=await load();let calls=0;
 const store={history:async()=>{calls++;return [];}};
 for(const access of [null,{privatePulse:true,capacity:false},{privatePulse:false,capacity:true}]){
  const handler=makeCapacityHandler({origin,verifyAccess:async()=>access,store});
  assert.equal((await handler(request({action:"history",days:7}))).status,403);
 }
 const handler=makeCapacityHandler({origin,verifyAccess:async()=>({privatePulse:true,capacity:true}),store});
 assert.equal((await handler(request({action:"history",days:7},{origin:"https://foreign.example"}))).status,403);
 assert.equal((await handler(request(null,{},"GET"))).status,405);assert.equal(calls,0);
});
test("allows only supported periods and returns aggregate fields without secrets",async()=>{
 const {makeCapacityHandler}=await load();let calls=0;
 const handler=makeCapacityHandler({origin,verifyAccess:async()=>({privatePulse:true,capacity:true}),store:{history:async days=>{calls++;assert.ok([7,30,90].includes(days));return [row];}}});
 for(const days of [7,30,90]){
  const res=await handler(request({action:"history",days}));assert.equal(res.status,200);assert.equal(res.headers.get("cache-control"),"no-store");
  const data=await res.json();assert.equal(data.snapshot.database_bytes,40000000);assert.equal(data.previous,null);assert.equal(data.history.length,1);assert.ok(!JSON.stringify(data).includes("secret"));assert.ok(!("body" in data.snapshot));
 }
 for(const days of [0,91,"7",null])assert.equal((await handler(request({action:"history",days}))).status,400);
 assert.equal((await handler(request({action:"history",days:7,padding:"x".repeat(1100)}))).status,413);assert.equal(calls,3);
});
test("empty history is explicit and invalid metrics or backend errors fail closed",async()=>{
 const {makeCapacityHandler}=await load();
 for(const rows of [[],[{...row,garden_bytes:"50000000"}],[{...row,messages_total:"9007199254740992"}],null]){
  const handler=makeCapacityHandler({origin,verifyAccess:async()=>({privatePulse:true,capacity:true}),store:{history:async()=>{if(rows===null)throw Error("private database detail");return rows;}}});
  const res=await handler(request({action:"history",days:7}));const data=await res.json();
  if(rows?.length===0){assert.equal(res.status,200);assert.equal(data.snapshot,null);}else{assert.equal(res.status,503);assert.deepEqual(data,{error:"service_unavailable"});}
 }
});
