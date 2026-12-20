const {test,expect}=require("@playwright/test");
test("two isolated browser contexts exchange persistent messages over HTTPS",async({browser})=>{
 const base=process.env.RCG_BROWSER_TEST_URL;
 if(!base||!/^https:\/\/127\.0\.0\.1:\d+$/.test(base))throw Error("disposable loopback HTTPS required");
 const room="c1000000-0000-4000-8000-000000000005";
 const a=await browser.newContext(),b=await browser.newContext();
 try{
  const pa=await a.newPage(),pb=await b.newPage();
  await Promise.all([pa.goto(base),pb.goto(base)]);
  const send=(page,data)=>page.evaluate(async data=>{
   const r=await fetch("/api/rcg-chat",{method:"POST",headers:{"content-type":"application/json"},credentials:"same-origin",body:JSON.stringify(data)});
   return {status:r.status,data:await r.json()};
  },data);
  expect((await send(pa,{action:"issue",nickname:"Browser A"})).status).toBe(201);
  expect((await send(pb,{action:"issue",nickname:"Browser B"})).status).toBe(201);
  expect(await pa.evaluate(()=>document.cookie)).not.toContain("__Host-rcg_session");
  const ca=(await a.cookies()).find(c=>c.name==="__Host-rcg_session");
  const cb=(await b.cookies()).find(c=>c.name==="__Host-rcg_session");
  expect(ca.httpOnly&&ca.secure).toBe(true);
  expect(ca.value).not.toBe(cb.value);
  const first=await send(pa,{action:"publish",room,body:"Browser A persistent message"});
  expect(first.status).toBe(201);
  expect((await send(pb,{action:"history",room})).data.messages).toEqual(expect.arrayContaining([expect.objectContaining({id:first.data.id})]));
  const reply=await send(pb,{action:"publish",room,body:"Browser B reply",reply_to:first.data.id});
  expect(reply.status).toBe(201);
  await pa.reload();
  expect((await send(pa,{action:"status"})).data).toMatchObject({valid:true,nickname:"Browser A"});
  expect((await send(pa,{action:"history",room})).data.messages).toEqual(expect.arrayContaining([expect.objectContaining({id:reply.data.id,reply_to:first.data.id})]));
  expect((await send(pb,{action:"delete",message:first.data.id})).status).toBe(404);
  expect((await send(pa,{action:"revoke"})).status).toBe(200);
  expect((await send(pa,{action:"publish",room,body:"Denied"})).status).toBe(401);
  expect((await send(pb,{action:"status"})).data.valid).toBe(true);
 }finally{await a.close();await b.close();}
});

test("actual chat interface publishes, replies and restores identity",async({browser})=>{
 const base=process.env.RCG_BROWSER_TEST_URL;
 if(!base||!/^https:\/\/127\.0\.0\.1:\d+$/.test(base))throw Error("disposable loopback HTTPS required");
 const a=await browser.newContext(),b=await browser.newContext();
 try{
  const pa=await a.newPage(),pb=await b.newPage();
  await Promise.all([pa.goto(base+"/chat.html"),pb.goto(base+"/chat.html")]);
  await pa.locator("#nickname").fill("UI Visitor A");
  await pa.locator("#message").fill("Actual interface message A");
  await pa.locator("#garden-compose button").click();
  await expect(pa.locator("#history")).toContainText("Actual interface message A");
  await pb.locator("#message").fill("Unsent draft B");
  const first=pb.locator(".garden-message").filter({hasText:"Actual interface message A"});
  await expect(first).toBeVisible({timeout:10000});
  await expect(pb.locator("#message")).toHaveValue("Unsent draft B");
  await pb.locator("#nickname").fill("UI Visitor B");
  await first.getByRole("button",{name:"Reply",exact:true}).click();
  await pb.locator("#message").fill("Actual interface reply B");
  await pb.locator("#garden-compose button").click();
  const reply=pb.locator(".garden-message").filter({hasText:"Actual interface reply B"});
  await expect(reply.locator(".reply-context")).toContainText("UI Visitor A");
  await expect(pa.locator("#history")).toContainText("Actual interface reply B",{timeout:10000});
  await pa.reload();
  await expect(pa.locator("#nickname")).toHaveValue("UI Visitor A");
  await expect(pa.locator("#nickname")).toHaveJSProperty("readOnly",true);
  await expect(pa.locator("#history")).toContainText("Actual interface reply B");
  await expect(pa.locator(".garden-message").filter({hasText:"Actual interface message A"}).getByRole("button",{name:"Delete",exact:true})).toBeVisible();
  await expect(pa.locator(".garden-message").filter({hasText:"Actual interface reply B"}).getByRole("button",{name:"Delete",exact:true})).toHaveCount(0);
  await pa.getByRole("button",{name:"Forget this device",exact:true}).click();
  await expect(pa.locator("#nickname")).toHaveValue("");
 }finally{await a.close();await b.close();}
});
