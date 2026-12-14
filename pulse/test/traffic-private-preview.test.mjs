import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrafficPreview} from '../src/traffic-private-preview.mjs';
const issuer='https://fixture.cloudflareaccess.com',audience='fixture-audience',ownerEmail='owner@fixture.example',hostname='ti-preview.fixture.example';
const now=()=>Date.parse('2026-12-14T12:00:00Z');
const b64=x=>Buffer.from(x).toString('base64url');
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'fixture-key',alg:'RS256',use:'sig'};
async function token(overrides={},header={}) {
 const h=b64(JSON.stringify({alg:'RS256',kid:'fixture-key',...header}));
 const p=b64(JSON.stringify({iss:issuer,aud:[audience],email:ownerEmail,type:'app',iat:now()/1000-60,exp:now()/1000+600,...overrides}));
 const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(h+'.'+p));
 return h+'.'+p+'.'+b64(new Uint8Array(sig));
}
const fixture=days=>({meta:{host:'runlu.ca',source:'Cloudflare Web Analytics / RUM',botsExcluded:true,days,timeZone:'America/Edmonton',readOnly:true,start:'2026-01-01T07:00:00Z',end:'2026-01-07T15:00:00Z'},summary:{rawPageViews:120,internalPageViews:20,pageViews:100,visits:80},trend:[{views:96}],pages:[{views:100}],internalPages:[{views:20}]});
function setup(options={}){let reads=0,keys=0;const handle=createTrafficPreview({hostname,access:{issuer,audience,ownerEmail,now,fetcher:async(url,init)=>{keys++;assert.equal(url.href,issuer+'/cdn-cgi/access/certs');assert.equal(init.redirect,'manual');return Response.json({keys:[jwk]})},...options.access},readAnalytics:async days=>{reads++;return fixture(days)}});return {handle,reads:()=>reads,keys:()=>keys}}
const req=(path='/',jwt,method='GET',host=hostname)=>new Request('https://'+host+path,{method,headers:jwt?{'cf-access-jwt-assertion':jwt}:{}});
test('unauthenticated request is denied before any data read',async()=>{const x=setup();assert.equal((await x.handle(req('/api/report'))).status,403);assert.equal(x.reads(),0)});
test('wrong host denied before token or data access',async()=>{const x=setup();assert.equal((await x.handle(req('/api/report',await token(),'GET','pulse.fixture.example'))).status,404);assert.equal(x.keys(),0);assert.equal(x.reads(),0)});
test('real signed owner token opens synthetic HTML with no-store headers',async()=>{const x=setup(),r=await x.handle(req('/zh-Hant.html',await token()));assert.equal(r.status,200);assert.match(await r.text(),/模擬預覽/);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(x.reads(),0)});
test('real signed owner token reads aggregate report',async()=>{const x=setup(),r=await x.handle(req('/api/report?days=7',await token()));assert.equal(r.status,200);const d=await r.json();assert.equal(d.audit.metrics.trendDifference,4);assert.equal(d.http,null);assert.equal(x.reads(),1)});
test('wrong owner, audience, issuer, expired and service token denied',async()=>{const x=setup();for(const claims of [{email:'other@fixture.example'},{aud:['other']},{iss:'https://other.cloudflareaccess.com'},{exp:now()/1000},{type:'service'}])assert.equal((await x.handle(req('/api/report',await token(claims)))).status,403);assert.equal(x.reads(),0)});
test('tampered signature denied',async()=>{const x=setup();const t=await token(),[h,p,s]=t.split('.');assert.equal((await x.handle(req('/api/report',h+'.'+p+'.'+(s[0]==='A'?'B':'A')+s.slice(1)))).status,403);assert.equal(x.reads(),0)});
test('invalid method, range and path never read data',async()=>{const x=setup(),t=await token();for(const [path,method,status] of [['/api/report','POST',405],['/api/report?days=90','GET',400],['/api/report?days=7&days=1','GET',400],['/other.html','GET',404]])assert.equal((await x.handle(req(path,t,method))).status,status);assert.equal(x.reads(),0)});
test('key provider redirect denied without follow',async()=>{let calls=0;const x=setup({access:{fetcher:async()=>{calls++;return new Response(null,{status:307,headers:{Location:'https://other.example/'}})}}});assert.equal((await x.handle(req('/api/report',await token()))).status,403);assert.equal(calls,1);assert.equal(x.reads(),0)});
test('cookie token uses same verification',async()=>{const x=setup(),t=await token();const r=await x.handle(new Request('https://'+hostname+'/',{headers:{cookie:'CF_Authorization='+t}}));assert.equal(r.status,200)});

test('live HTML requires authorization and never reads on denial',async()=>{const x=setup();assert.equal((await x.handle(req('/zh-Hans.html?mode=live'))).status,403);assert.equal(x.reads(),0)});
test('authorized live HTML presents audited aggregate and preserves live locale links',async()=>{const x=setup(),r=await x.handle(req('/zh-Hans.html?mode=live&days=7',await token()));assert.equal(r.status,200);const h=await r.text();assert.match(h,/报告公开浏览量/);assert.match(h,/>100<\/strong>/);assert.match(h,/TREND_MISMATCH/);assert.match(h,/zh-Hant.html\?mode=live&amp;days=7/);assert(!h.includes('模拟预览'));assert.equal(x.reads(),1)});
test('invalid live mode or duplicated range does not read',async()=>{const x=setup(),t=await token();for(const p of ['/en.html?mode=live&days=90','/en.html?mode=live&mode=demo','/en.html?mode=live&days=1&days=7'])assert.equal((await x.handle(req(p,t))).status,400);assert.equal(x.reads(),0)});
