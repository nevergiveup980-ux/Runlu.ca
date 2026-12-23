const {test,expect}=require("@playwright/test");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const url=pathToFileURL(path.resolve("chat.html")).href;
test.beforeEach(async({page})=>{await page.goto(url);});
test("five languages and room title",async({page})=>{
 for(const lang of ["zh-Hans","zh-Hant","fr","es","en"]){
 await page.locator("#garden-language").selectOption(lang);
 await expect(page.locator("html")).toHaveAttribute("lang",lang);
 await page.locator('[data-room="6"]').click();
 await expect(page.locator("#conversation-title")).toHaveText(await page.locator('[data-room="6"]').innerText());
 }
});
test("room drafts and disabled posting",async({page})=>{
 await page.locator("#message").fill("hello");
 await expect(page.locator("#message-count")).toHaveText("5/1000");
 await page.locator('[data-room="6"]').click();
 await expect(page.locator("#message")).toHaveValue("");
 await page.locator('[data-room="5"]').click();
 await expect(page.locator("#message")).toHaveValue("hello");
 await expect(page.locator("#garden-compose button")).toBeDisabled();
});
test("history treats markup as text",async({page})=>{
 await page.evaluate(()=>window.RunluChatHistory.render(document.querySelector("#history"),[{id:"test",nickname:"<b>name</b>",body:"<img src=x onerror=alert(1)>",created_at:"2026-12-19T00:00:00Z"}]));
 await expect(page.locator("#history .message-body")).toHaveText("<img src=x onerror=alert(1)>");
 await expect(page.locator("#history img")).toHaveCount(0);
});
test("mobile layout fits viewport",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("homepage preserves forum and adds chat entries",async({page})=>{
 await page.goto(pathToFileURL(path.resolve("index.html")).href);
 for(const nav of [".desktop-nav","#mobileMenu"]){
  await expect(page.locator(nav+' a[href="forum.html"]')).toHaveCount(1);
  await expect(page.locator(nav+' a[href="chat.html"]')).toHaveCount(1);
 }
 await expect(page.locator('.rcg-home-entry a[href="chat.html"]')).toHaveCount(1);
 expect(await page.evaluate(()=>!!(document.querySelector(".hero").compareDocumentPosition(document.querySelector(".rcg-home-entry")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 await page.locator(".rcg-home-entry a").click();
 await expect(page).toHaveURL(/chat\.html$/);
});

async function mountTestRuntime(page){
 await page.evaluate(()=>{
  const rows=new Map();let seq=0;
  window.testCalls=[];window.testFail=false;
  window.testRuntime=window.RunluChatRuntime.mount({
   async issue(name){window.testCalls.push(["issue",name]);},
   async history(room){return {messages:(rows.get(room)||[]).slice()};},
   async publish(room,body,reply){window.testCalls.push(["publish",room,body,reply]);if(window.testFail)throw Error("offline");const id="test-"+(++seq);rows.set(room,[{id,nickname:"Guest",body,reply_to:reply,created_at:"2026-12-20T00:00:00Z"},...(rows.get(room)||[])]);return {id};},
   clearIdentity(){window.testCalls.push(["clear"]);}
  });
 });
}
test("runtime issues identity, posts and replies",async({page})=>{
 await mountTestRuntime(page);
 await page.locator("#nickname").fill("Guest");
 await page.locator("#message").fill("First thought");
 await page.locator("#garden-compose button").click();
 await expect(page.locator("#history .message-body")).toHaveText("First thought");
 await expect(page.locator("#message")).toHaveValue("");
 await page.locator("#history .message-actions button").first().click();
 await page.locator("#message").fill("A reply");
 await page.locator("#garden-compose button").click();
 await expect(page.locator("#history .message-body")).toHaveCount(2);
 const calls=await page.evaluate(()=>window.testCalls);
 expect(calls.filter(c=>c[0]==="issue")).toHaveLength(1);
 expect(calls.filter(c=>c[0]==="publish")[1][3]).toBe("test-1");
});
test("runtime room history isolation and return",async({page})=>{
 await mountTestRuntime(page);
 await page.locator("#nickname").fill("Guest");
 await page.locator("#message").fill("General only");
 await page.locator("#garden-compose button").click();
 await expect(page.locator("#history .message-body")).toHaveText("General only");
 await page.locator('[data-room="8"]').click();
 await expect(page.locator("#history .message-body")).toHaveCount(0);
 await page.locator('[data-room="5"]').click();
 await expect(page.locator("#history .message-body")).toHaveText("General only");
});
test("runtime preserves failed draft and disables posting on dispose",async({page})=>{
 await mountTestRuntime(page);
 await page.evaluate(()=>window.testFail=true);
 await page.locator("#nickname").fill("Guest");
 await page.locator("#message").fill("Keep this draft");
 await page.locator("#garden-compose button").click();
 await expect(page.locator("#garden-compose button")).toBeEnabled();
 await expect(page.locator("#message")).toHaveValue("Keep this draft");
 await expect(page.locator("#history .message-body")).toHaveCount(0);
 await page.evaluate(()=>window.testRuntime.dispose());
 await expect(page.locator("#garden-compose button")).toBeDisabled();
 expect(await page.evaluate(()=>window.testCalls.some(c=>c[0]==="clear"))).toBe(true);
});

test("restored session reports using localized choices and can revoke",async({page})=>{
 await page.evaluate(()=>{
  window.communityCalls=[];
  window.RunluChatRuntime.mount({
   async status(){return {valid:true,nickname:"Guest"};},
   async history(){return {messages:[{id:"other",nickname:"Guest",body:"Other visitor",created_at:"2026-12-20T00:00:00Z"}]};},
   async react(id,active){window.communityCalls.push(["react",id,active]);return {active};},
   async report(id,reason){window.communityCalls.push(["report",id,reason]);return {reported:true};},
   async revoke(){return {revoked:true};},async remove(){throw Error("not_owner");},clearIdentity(){}
  });
 });
 await expect(page.locator("#nickname")).toHaveValue("Guest");
 await expect(page.locator("#nickname")).toHaveAttribute("readonly","");
 await expect(page.getByRole("button",{name:"Delete",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Resonate",exact:true}).click();
 await page.getByRole("button",{name:"Report",exact:true}).click();
 await page.locator("dialog select").selectOption("privacy");
 await page.locator("dialog").getByRole("button",{name:"Submit",exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.communityCalls)).toEqual([["react","other",true],["report","other","privacy"]]);
 await page.getByRole("button",{name:"Forget this device",exact:true}).click();
 await expect(page.locator("#nickname")).toHaveValue("");
 await expect(page.locator("#history .message-body")).toHaveText("Other visitor");
});

test("restores private ownership and reaction, then clears on revoke",async({page})=>{
 await page.evaluate(()=>{
  window.stateCalls=[];
  window.RunluChatRuntime.mount({
   async status(){return {valid:true,nickname:"Same name"};},
   async history(){return {messages:[{id:"mine",nickname:"Same name",body:"My historical message",created_at:"2026-12-20T00:00:00Z"},{id:"other",nickname:"Same name",body:"Other historical message",created_at:"2026-12-20T00:00:00Z"}]};},
   async messageState(ids){return {states:ids.map(id=>({message_id:id,owned:id==="mine",reacted:id==="other"}))};},
   async react(id,active){window.stateCalls.push([id,active]);return {active};},
   async remove(){return {deleted:true};},async revoke(){return {revoked:true};},clearIdentity(){}
  });
 });
 const mine=page.locator(".garden-message").filter({hasText:"My historical message"});
 const other=page.locator(".garden-message").filter({hasText:"Other historical message"});
 await expect(mine.getByRole("button",{name:"Delete",exact:true})).toHaveCount(1);
 await expect(other.getByRole("button",{name:"Delete",exact:true})).toHaveCount(0);
 await expect(other.getByRole("button",{name:"Resonate",exact:true})).toHaveAttribute("aria-pressed","true");
 await other.getByRole("button",{name:"Resonate",exact:true}).click();
 await expect(other.getByRole("button",{name:"Resonate",exact:true})).toHaveAttribute("aria-pressed","false");
 expect(await page.evaluate(()=>window.stateCalls)).toEqual([["other",false]]);
 await page.getByRole("button",{name:"Forget this device",exact:true}).click();
 await expect(mine.getByRole("button",{name:"Delete",exact:true})).toHaveCount(0);
 await expect(page.locator(".message-body")).toHaveCount(2);
});

test("late private state cannot contaminate another room",async({page})=>{
 await page.evaluate(()=>{
  const general=window.RunluChatRooms.get("5").id;
  window.RunluChatRuntime.mount({
   async status(){return {valid:true,nickname:"Guest"};},
   async history(room){return {messages:[{id:room===general?"old":"new",nickname:"Guest",body:room===general?"Old room":"New room",created_at:"2026-12-20T00:00:00Z"}]};},
   async messageState(ids){if(ids.includes("old"))return new Promise(resolve=>{window.finishOld=()=>resolve({states:[{message_id:"old",owned:true,reacted:true}]});});return {states:[{message_id:"new",owned:false,reacted:false}]};},
   async remove(){return {deleted:true};},async react(id,active){return {active};},clearIdentity(){}
  });
 });
 await expect.poll(()=>page.evaluate(()=>typeof window.finishOld)).toBe("function");
 await page.locator('[data-room="6"]').click();
 await expect(page.locator(".message-body")).toHaveText("New room");
 await page.evaluate(()=>window.finishOld());
 await expect(page.locator(".message-body")).toHaveText("New room");
 await expect(page.getByRole("button",{name:"Delete",exact:true})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Resonate",exact:true})).toHaveAttribute("aria-pressed","false");
});

test("active session changes without page reload and preserves draft",async({page})=>{
 await page.evaluate(()=>{
  window.clock=Date.now();Date.now=()=>window.clock;
  window.sessionMode="normal";window.statusCalls=0;
  window.RunluChatRefresh={start(fn){window.tickSession=fn;return {dispose(){}};}};
  window.RunluChatRuntime.mount({
   async status(){window.statusCalls++;if(window.sessionMode==="offline")throw Error("offline");return window.sessionMode==="expired"?{valid:false}:{valid:true,nickname:"Guest",blocked:window.sessionMode==="blocked"};},
   async history(){return {messages:[{id:"mine",nickname:"Guest",body:"Historical message",created_at:"2026-12-20T00:00:00Z"}]};},
   async messageState(){return {states:[{message_id:"mine",owned:true,reacted:false}]};},
   async remove(){return {deleted:true};},async revoke(){return {revoked:true};},clearIdentity(){}
  },{autoRefresh:true});
 });
 await expect(page.locator("#nickname")).toHaveValue("Guest");
 await page.locator("#message").fill("Unsent draft");
 const tick=mode=>page.evaluate(async mode=>{window.sessionMode=mode;window.clock+=61000;return window.tickSession();},mode);
 await tick("blocked");
 await expect(page.locator("#garden-compose button")).toBeDisabled();
 await expect(page.getByRole("status").filter({hasText:"Posting is restricted"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Delete",exact:true})).toBeVisible();
 const count=await page.evaluate(()=>window.statusCalls);
 await page.evaluate(()=>window.tickSession());
 expect(await page.evaluate(()=>window.statusCalls)).toBe(count);
 await tick("offline");
 await expect(page.locator("#garden-compose button")).toBeDisabled();
 await tick("normal");
 await expect(page.locator("#garden-compose button")).toBeEnabled();
 await tick("expired");
 await expect(page.locator("#nickname")).toHaveValue("");
 await expect(page.getByRole("button",{name:"Delete",exact:true})).toHaveCount(0);
 await expect(page.locator("#message")).toHaveValue("Unsent draft");
 await expect(page.locator("#history")).toContainText("Historical message");
});


// 12D: explicit localized read-only state, and no false success after a server-side lock.
const readOnlyLabels={
 en:"Read-only preview. The write window is closed; your draft is not sent.",
 "zh-Hans":"只读预览。写入窗口已关闭；草稿不会发送。",
 "zh-Hant":"唯讀預覽。寫入時段已關閉；草稿不會傳送。",
 fr:"Aperçu en lecture seule. La fenêtre de publication est fermée ; votre brouillon n’est pas envoyé.",
 es:"Vista de solo lectura. La ventana de publicación está cerrada; tu borrador no se envía."
};
test("five-language read-only notice and disabled submit retain room drafts",async({page})=>{
 await page.locator("#nickname").fill("Synthetic");
 await page.locator("#message").fill("Unsent draft");
 for(const [lang,notice] of Object.entries(readOnlyLabels)){
  await page.locator("#garden-language").selectOption(lang);
  await expect(page.locator("#rcg-readonly-notice")).toBeVisible();
  await expect(page.locator("#rcg-readonly-notice")).toHaveText(notice);
  await expect(page.locator("#garden-compose button")).toBeDisabled();
  await page.locator("#garden-compose").evaluate(form=>form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  await expect(page.locator("#message")).toHaveValue("Unsent draft");
  await expect(page.locator("#history .message-body")).toHaveCount(0);
 }
});
test("runtime relocks on server rejection, keeps draft and localizes notice",async({page})=>{
 await page.evaluate(()=>{
  window.testPublishCalls=0;
  window.RunluChatRuntime.mount({
   async issue(){},async history(){return {messages:[]};},
   async publish(){window.testPublishCalls++;throw Error("preview_read_only");},
   clearIdentity(){}
  });
 });
 await expect(page.locator("#rcg-readonly-notice")).toBeHidden();
 await page.locator("#nickname").fill("Synthetic");
 await page.locator("#message").fill("Keep on lock");
 await page.locator("#garden-compose button").click();
 await expect(page.locator("#garden-compose button")).toBeDisabled();
 for(const [lang,notice] of Object.entries(readOnlyLabels)){
  await page.locator("#garden-language").selectOption(lang);
  await expect(page.locator("#rcg-readonly-notice")).toBeVisible();
  await expect(page.locator("#rcg-readonly-notice")).toHaveText(notice);
  await expect(page.locator("#message")).toHaveValue("Keep on lock");
  await expect(page.locator("#history .message-body")).toHaveCount(0);
  await page.locator("#garden-compose").evaluate(form=>form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
 }
 expect(await page.evaluate(()=>window.testPublishCalls)).toBe(1);
});
test("invalid publish acknowledgement does not clear the draft",async({page})=>{
 await page.evaluate(()=>window.RunluChatRuntime.mount({async issue(){},async history(){return {messages:[]};},async publish(){return {};},clearIdentity(){}}));
 await page.locator("#nickname").fill("Synthetic");
 await page.locator("#message").fill("Unconfirmed");
 await page.locator("#garden-compose button").click();
 await expect(page.locator("#garden-compose button")).toBeEnabled();
 await expect(page.locator("#message")).toHaveValue("Unconfirmed");
 await expect(page.locator("#history .message-body")).toHaveCount(0);
});

test("server rejects identity issuance without attempting publish or clearing draft",async({page})=>{
 await page.evaluate(()=>{
  window.testPublishCalls=0;
  window.RunluChatRuntime.mount({async issue(){throw Error("preview_read_only");},async history(){return {messages:[]};},async publish(){window.testPublishCalls++;},clearIdentity(){}});
 });
 await page.locator("#nickname").fill("Synthetic");
 await page.locator("#message").fill("Draft remains");
 await page.locator("#garden-compose button").click();
 await expect(page.locator("#garden-compose button")).toBeDisabled();
 await expect(page.locator("#rcg-readonly-notice")).toBeVisible();
 await expect(page.locator("#message")).toHaveValue("Draft remains");
 expect(await page.evaluate(()=>window.testPublishCalls)).toBe(0);
});


// A loopback-intercepted browser preview exercises the actual bootstrap timer, not a synthetic click.
test("bootstrap auto-closes, retains draft and four rooms remain readable",async({page})=>{
 const fs=require("node:fs");
 const assets=["chat.html","chat.css","chat-i18n.js","chat-history.js","chat-api.js","chat-rooms.js","chat-controller.js","chat.js","chat-runtime.js","chat-refresh.js","chat-preview-bootstrap.js"];
 let end=0,writeRequests=0,readRequests=0;
 await page.route("https://rcg.test/**",async route=>{
  const pathname=new URL(route.request().url()).pathname;
  if(pathname==="/api/rcg-preview-ready"){
   const now=Date.now();end||=now+2200;
   return route.fulfill({json:{enabled:now<end,mode:"isolated-preview",writeUntilUtc:new Date(end).toISOString(),serverNowUtc:new Date(now).toISOString()}});
  }
  if(pathname==="/api/rcg-chat"){
   const p=route.request().postDataJSON();
   if(p.action==="status")return route.fulfill({json:{valid:false}});
   if(p.action==="history"){readRequests++;return route.fulfill({json:{messages:[]}});}
   writeRequests++;return route.fulfill({status:503,json:{error:"preview_read_only"}});
  }
  const file=pathname.slice(1);
  if(assets.includes(file))return route.fulfill({body:fs.readFileSync(file),contentType:file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":"text/html"});
  return route.fulfill({status:404,body:"not found"});
 });
 await page.goto("https://rcg.test/chat.html");
 await expect(page.locator("#garden-compose button")).toBeEnabled();
 await page.locator("#nickname").fill("Synthetic");
 await page.locator("#message").fill("Keep until closed");
 await expect(page.locator("#garden-compose button")).toBeDisabled({timeout:5000});
 for(const [lang,notice] of Object.entries(readOnlyLabels)){
  await page.locator("#garden-language").selectOption(lang);
  await expect(page.locator("#rcg-readonly-notice")).toHaveText(notice);
  await expect(page.locator("#rcg-readonly-notice")).toBeVisible();
  await expect(page.locator("#message")).toHaveValue("Keep until closed");
 }
 for(const key of ["6","7","8","5"])await page.locator('[data-room="'+key+'"]').click();
 await expect.poll(()=>readRequests).toBeGreaterThanOrEqual(5);
 await expect(page.locator("#message")).toHaveValue("Keep until closed");
 expect(writeRequests).toBe(0);
});

// Persistent grant can close before the advertised cutoff; rejection must never imply send success.
test("ledger rejection before advertised deadline preserves drafts in five languages",async({page})=>{
 await page.goto("file://"+require("node:path").resolve("chat.html"));
 await page.evaluate(()=>{
  window.RunluChatRuntime.mount({async issue(){throw Error("preview_read_only");},async history(){return {messages:[]};},async publish(){throw Error("preview_read_only");},clearIdentity(){}});
 });
 await page.locator("#nickname").fill("Synthetic");
 await page.locator("#message").fill("Ledger closed, keep draft");
 await page.locator("#garden-compose button").click();
 await expect(page.locator("#garden-compose button")).toBeDisabled();
 for(const [lang,notice] of Object.entries(readOnlyLabels)){
  await page.locator("#garden-language").selectOption(lang);
  await expect(page.locator("#rcg-readonly-notice")).toHaveText(notice);
  await expect(page.locator("#message")).toHaveValue("Ledger closed, keep draft");
 }
});

// 12L. Actual browser loading the independent preview entry point with the
// backend boundary intercepted. No external requests or real user records.
const historyAssets=["chat.html","chat.css","chat-i18n.js","chat-history.js","chat-api.js","chat-rooms.js","chat-controller.js","chat.js","chat-runtime.js","chat-refresh.js","chat-preview-bootstrap.js"];
const fixtureRooms={general:"c1000000-0000-4000-8000-000000000005",life:"c1000000-0000-4000-8000-000000000006",creativity:"c1000000-0000-4000-8000-000000000007",wellness:"c1000000-0000-4000-8000-000000000008"};
const historyTranslations={
 en:["Loading message history…","No messages in this space yet.","Unable to load history.","Try again","Deleted message","Earlier message (not loaded)"],
 "zh-Hans":["正在加载历史留言…","这个园地还没有留言。","无法加载历史留言。","重试","留言已删除","较早留言（尚未载入）"],
 "zh-Hant":["正在載入歷史留言…","這個園地還沒有留言。","無法載入歷史留言。","重試","留言已刪除","較早留言（尚未載入）"],
 fr:["Chargement de l’historique…","Aucun message dans cet espace pour le moment.","Impossible de charger l’historique.","Réessayer","Message supprimé","Message antérieur (non chargé)"],
 es:["Cargando el historial…","Aún no hay mensajes en este espacio.","No se pudo cargar el historial.","Reintentar","Mensaje eliminado","Mensaje anterior (sin cargar)"]
};
async function routeReadonlyFixture(page,host="rcg.test",mode="isolated-preview"){
 const fs=require("node:fs");
 const calls=[],readiness={count:0,enabled:false,mode};let unblock;const initial=new Promise(resolve=>unblock=resolve);
 let failOlder=true,delayOnce=true;
 const row=(id,body,more={})=>({id,nickname:"Synthetic",body,created_at:"2026-12-20T00:00:00.000Z",...more});
 const rows=Array.from({length:30},(_,i)=>row("general-"+i,"General synthetic "+i));
 rows[0]={...rows[0],reply_to:"older-parent"};
 rows[1]={...rows[1],nickname:null,body:null,deleted:true};
 rows[2]={...rows[2],reply_to:"general-1"};
 await page.route("https://"+host+"/**",async route=>{
  const pathname=new URL(route.request().url()).pathname;
  if(pathname==="/api/rcg-preview-ready"){
   readiness.count++;const now=Date.now();
   return route.fulfill({json:{enabled:readiness.enabled,mode:readiness.mode,...(readiness.enabled?{writeUntilUtc:new Date(now+60000).toISOString(),serverNowUtc:new Date(now).toISOString()}: {})}});
  }
  if(pathname==="/api/rcg-chat"){
   const p=route.request().postDataJSON();calls.push(p);
   if(p.action!=="history")return route.fulfill({status:503,json:{error:"preview_read_only"}});
   if(p.room===fixtureRooms.general){
    if(delayOnce){delayOnce=false;await initial;}
    if(p.before){
     if(failOlder){failOlder=false;return route.fulfill({status:503,json:{error:"request_failed"}});}
     return route.fulfill({json:{messages:[row("older-parent","Older stored parent",{nickname:"Parent"}),row("older-second","Older second")]}});
    }
    return route.fulfill({json:{messages:rows}});
   }
   if(p.room===fixtureRooms.life)return route.fulfill({json:{messages:[row("life-only","Life synthetic")]}});
   return route.fulfill({json:{messages:[]}});
  }
  const file=pathname.slice(1);
  if(historyAssets.includes(file))return route.fulfill({body:fs.readFileSync(file),contentType:file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":"text/html"});
  return route.fulfill({status:404,body:"Not found"});
 });
 return {calls,readiness,unblock};
}
for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
 test("12L cold private readonly history, pagination, five languages and lock, "+viewport.width+"px",async({page})=>{
  await page.setViewportSize(viewport);
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const {calls,readiness,unblock}=await routeReadonlyFixture(page);
  await page.goto("https://rcg.test/chat.html");
  await expect(page.locator("#rcg-history-text")).toHaveText(historyTranslations.en[0]);
  await expect(page.locator("#history")).toHaveAttribute("aria-busy","true");
  await expect(page.locator("#rcg-history-static")).toBeHidden();
  await expect(page.locator("#rcg-static-rooms")).toBeHidden();
  await expect(page.locator("#garden-compose button")).toBeDisabled();
  unblock();
  await expect(page.locator(".garden-message")).toHaveCount(30);
  await expect(page.locator("#rcg-history-state")).toBeHidden();
  await expect(page.locator(".reply-context").first()).toContainText(historyTranslations.en[5]);
  await expect(page.locator(".reply-context").last()).toContainText(historyTranslations.en[4]);
  await page.locator("#message").fill("Never submitted");
  // The first older-page request deliberately fails. Existing rows stay
  // visible, and localized error/retry controls are distinct from empty state.
  await page.locator(".older-messages").click();
  await expect(page.locator("#rcg-history-retry")).toBeVisible();
  for(const [lang,words] of Object.entries(historyTranslations)){
   await page.locator("#garden-language").selectOption(lang);
   await expect(page.locator("#rcg-history-text")).toContainText(words[2]);
   await expect(page.locator("#rcg-history-retry")).toHaveText(words[3]);
   await expect(page.locator(".garden-message")).toHaveCount(30);
   await expect(page.locator(".garden-message").nth(1)).toHaveText(words[4]);
   await expect(page.locator(".reply-context").first()).toContainText(words[5]);
   await expect(page.locator(".reply-context").last()).toContainText(words[4]);
   for(const action of await page.locator(".message-actions button").all())await expect(action).toBeDisabled();
   await expect(page.locator("#garden-compose button")).toBeDisabled();
   await expect(page.locator("#rcg-readonly-notice")).toHaveText(readOnlyLabels[lang]);
   await expect(page.locator("#message")).toHaveValue("Never submitted");
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  }
  await page.locator("#rcg-history-retry").click();
  await expect(page.locator(".garden-message")).toHaveCount(32);
  await expect(page.locator(".reply-context").first()).toContainText("Parent");
  await expect(page.locator("#rcg-history-state")).toBeHidden();
  await expect(page.locator(".older-messages")).toHaveCount(0);
  const paged=calls.filter(x=>x.before);
  expect(paged).toHaveLength(2);
  expect(paged.every(x=>x.before.id==="general-29"&&x.before.time==="2026-12-20T00:00:00.000Z")).toBe(true);
  await page.locator('[data-room="6"]').click();
  await expect(page.locator(".message-body")).toHaveText("Life synthetic");
  await expect(page.locator("#message")).toHaveValue("");
  for(const key of ["7","8"]){
   await page.locator('[data-room="'+key+'"]').click();
   await expect(page.locator(".garden-message")).toHaveCount(0);
   for(const [lang,words] of Object.entries(historyTranslations)){
    await page.locator("#garden-language").selectOption(lang);
    await expect(page.locator("#rcg-history-state")).toBeVisible();
    await expect(page.locator("#rcg-history-text")).toHaveText(words[1]);
    await expect(page.locator("#rcg-history-retry")).toBeHidden();
   }
  }
  await page.locator('[data-room="5"]').click();
  await expect(page.locator(".garden-message")).toHaveCount(30);
  await expect(page.locator("#message")).toHaveValue("Never submitted");
  // An initially read-only mount may not reopen without explicit fresh load.
  readiness.enabled=true;
  await page.evaluate(()=>{window.dispatchEvent(new Event("online"));document.dispatchEvent(new Event("visibilitychange"));document.querySelector("#garden-compose").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});
  await expect(page.locator("#garden-compose button")).toBeDisabled();
  await expect(page.locator("#message")).toHaveValue("Never submitted");
  expect(readiness.count).toBe(1);
  expect(calls.every(c=>c.action==="history")).toBe(true);
  expect(new Set(calls.map(c=>c.room))).toEqual(new Set(Object.values(fixtureRooms)));
  expect(errors).toEqual([]);
 });
}
test("12L static/public and unverified response never mount API history",async({page})=>{
 const localCalls=[];page.on("request",r=>{if(r.url().includes("/api/rcg"))localCalls.push(r.url());});
 await page.goto(url);await expect(page.locator("#rcg-history-static")).toBeVisible();
 expect(localCalls).toEqual([]);
 const publicFixture=await routeReadonlyFixture(page,"runlu.ca");
 publicFixture.readiness.enabled=true;
 await page.goto("https://runlu.ca/chat.html");
 await expect(page.locator("#rcg-readonly-notice")).toBeVisible();
 await expect(page.locator("#rcg-history-static")).toBeVisible();
 expect(publicFixture.readiness.count).toBe(0);
 expect(publicFixture.calls).toEqual([]);
 const unknown=await routeReadonlyFixture(page,"unknown.test","public");
 await page.goto("https://unknown.test/chat.html");
 await expect.poll(()=>unknown.readiness.count).toBe(1);
 await expect(page.locator("#rcg-history-static")).toBeVisible();
 await expect(page.locator("#garden-compose button")).toBeDisabled();
 expect(unknown.calls).toEqual([]);
});
