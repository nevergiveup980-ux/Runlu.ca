// Test-only Playwright routing of HTTPS preview traffic directly into the actual local Miniflare Worker.
// No production network, credentials, or remote DB; synthetic data only.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
const require=createRequire(import.meta.url);
const {Miniflare}=require(process.env.MF_ENTRY);
const {chromium,webkit}=require(process.env.RCG_PLAYWRIGHT_ENTRY||'playwright');
const origin='https://preview.example',fixture='.rcg12l-browser-worker.mjs';
const room='c1000000-0000-4000-8000-00000000000';
const schema=readFileSync('database/rcg-d1-preview-schema.sql','utf8');
const ledger=readFileSync('database/rcg-d1-grant-ledger-draft.sql','utf8');
const paths=['chat.html','chat.css','chat-i18n.js','chat-history.js','chat-api.js','chat-rooms.js','chat-controller.js','chat.js','chat-runtime.js','chat-refresh.js','chat-preview-bootstrap.js'];
const assetText=Object.fromEntries(paths.map(p=>['/'+p,readFileSync(join(process.env.RCG_BASELINE_ASSETS||'.',p),'utf8')]));
writeFileSync(fixture,`import worker from './core/rcg-d1-worker.mjs';
const seed=${JSON.stringify(schema)},ledger=${JSON.stringify(ledger)},assets=${JSON.stringify(assetText)};
const room=${JSON.stringify(room)};
const id=n=>'10000000-0000-4000-8000-'+(''+n).padStart(12,'0');
export default {async fetch(req,env){
 if(new URL(req.url).pathname==='/__local_seed'){
  const db=env.RCG_DB;
  for(const st of seed.replace(/^--.*$/gm,'').split(';').map(x=>x.trim()).filter(Boolean))await db.prepare(st).run();
  for(const st of ledger.split('-- rcg-ledger-statement').map(x=>x.trim()).filter(Boolean))await db.prepare(st).run();
  await db.prepare('INSERT INTO identities(id,token_hash,nickname,created_at,expires_at) VALUES(?,?,?,?,?)').bind(id(900),'e'.repeat(64),'Synthetic-Author',1,9999999999999).run();
  const base=Date.UTC(2026,11,22,12);
  for(let n=1;n<=32;n++){
   await db.prepare('INSERT INTO messages(id,room_id,author_id,reply_to,body,created_at,deleted_at) VALUES(?,?,?,?,?,?,?)').bind(id(n),room+'5',id(900),n===32?id(31):null,n===31?null:n===32?'Reply to deleted parent':n===1?'Oldest real D1 message':'General row '+n,base+n,n===31?base+33:null).run();
  }
  for(let n=6;n<=8;n++)await db.prepare('INSERT INTO messages(id,room_id,author_id,body,created_at) VALUES(?,?,?,?,?)').bind(id(100+n),room+n,id(900),'Actual room '+n,base+n).run();
  return Response.json({count:35});
 }
 return worker.fetch(req,{...env,RCG_ORIGIN:'https://preview.example',RCG_ENABLE_WRITES:'false',RCG_PREVIEW_ACTIVE:'false',ASSETS:{fetch:async req=>{const p=new URL(req.url).pathname;return new Response(assets[p]||'',{headers:{'Content-Type':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html'}});}}});
}};
`,{flag:'wx'});
const mf=new Miniflare({host:'127.0.0.1',port:0,modules:true,scriptPath:fixture,modulesRoot:process.cwd(),modulesRules:[{type:'ESModule',include:['**/*.js','**/*.mjs'],fallthrough:true}],compatibilityDate:'2025-07-18',d1Databases:{RCG_DB:'rcg12l-browser-real-readonly'}});
try{
 await mf.ready; assert.equal((await (await mf.dispatchFetch(origin+'/__local_seed')).json()).count,35);
 for(const [name,engine,viewport] of [['Chromium desktop',chromium,{width:1200,height:900}],['WebKit mobile',webkit,{width:390,height:844}]].filter(([name])=>process.env.RCG_BROWSER_ENGINES!=='chromium'||name.startsWith('Chromium'))){
  const b=await engine.launch({headless:true,...(name.startsWith("Chromium")&&process.env.RCG_CHROMIUM?{executablePath:process.env.RCG_CHROMIUM}:{}),...(name.startsWith("WebKit")&&process.env.RCG_WEBKIT?{executablePath:process.env.RCG_WEBKIT}:{})});
  try{
   const page=await b.newPage({viewport});const errors=[],actions=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const req=route.request(),url=req.url();if(!url.startsWith(origin+'/'))return route.abort();
    const body=req.postData();if(body)actions.push(JSON.parse(body).action);
    const r=await mf.dispatchFetch(url,{method:req.method(),headers:req.headers(),...(body?{body}:{})});
    return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers.entries()),body:Buffer.from(await r.arrayBuffer())});
   });
   const ready=page.waitForResponse(r=>r.url()===origin+'/api/rcg-preview-ready');
   await page.goto(origin+'/chat.html');
   assert.equal((await (await ready).json()).enabled,false);
   if(process.env.RCG_BASELINE_ASSETS){
    await page.waitForTimeout(450);
    assert.equal(await page.locator('#history .garden-message').count(),0);
    assert.equal(actions.includes('history'),false);
    assert.equal(await page.locator('#garden-compose button').isDisabled(),true);
    assert.ok((await page.locator('.empty').innerText()).includes('No live messages'));
    console.log('BASELINE REPRODUCED',name,'real local D1 seed 35, readiness false, history requests zero, old placeholder visible');
    continue;
   }
   await page.locator('#history .message-body').filter({hasText:'Reply to deleted parent'}).waitFor();
   assert.equal(await page.locator('#history .garden-message').count(),30);
   assert.equal(await page.locator('#history .reply-context').count(),1);
   assert.equal(await page.locator('#history .garden-message .muted').count(),1);
   assert.ok((await page.locator('#history .reply-context').innerText()).toLowerCase().includes('deleted'));
   assert.equal(await page.locator('#garden-compose button').isDisabled(),true);
   assert.equal(await page.locator('#history .message-actions button:enabled').count(),0);
   await page.locator('#history .older-messages').click();
   await page.locator('#history .message-body').filter({hasText:'Oldest real D1 message'}).waitFor();
   assert.equal(await page.locator('#history .garden-message').count(),32);
   await page.locator('#message').fill('Synthetic draft survives');
   for(const lang of ['en','zh-Hans','zh-Hant','fr','es']){
    await page.locator('#garden-language').selectOption(lang);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('#garden-compose button').isDisabled(),true);
    assert.equal(await page.locator('#message').inputValue(),'Synthetic draft survives');
    assert.ok(await page.locator('#rcg-readonly-notice').isVisible());
    assert.equal(await page.locator('#history .garden-message').count(),32);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   for(let n=6;n<=8;n++){
    await page.locator('[data-room="'+n+'"]').click();
    await page.locator('#history .message-body').filter({hasText:'Actual room '+n}).waitFor();
    assert.equal(await page.locator('#history .garden-message').count(),1);
   }
   await page.locator('[data-room="5"]').click();
   await page.locator('#history .message-body').filter({hasText:'Reply to deleted parent'}).waitFor();
   assert.equal(await page.locator('#message').inputValue(),'Synthetic draft survives');
   assert.equal(errors.length,0,errors.join(';')); assert.ok(actions.includes('history'));
   assert.ok(actions.every(a=>['history','status','message_state'].includes(a)),JSON.stringify(actions));
   console.log('PASS',name,'fresh locked actual Worker+Miniflare D1, 4 rooms, 30+2 pagination, reply/tombstone, five languages, draft, actions disabled, no mutation requests or pageerror');
  }finally{await b.close();}
 }
}finally{await mf.dispose();unlinkSync(fixture);}
