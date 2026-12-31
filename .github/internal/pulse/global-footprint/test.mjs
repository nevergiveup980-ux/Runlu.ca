import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {normalize,summarize} from './data.mjs';
import {appendSnapshot,readFootprint,readCumulative,handleFootprint,captureWindows,calgaryDate} from './server.mjs';
import world,{continents} from './world.mjs';
import {L} from './strings.mjs';
import {makePulseWorker} from './worker.mjs';
import {createAccessAuthorizer} from './access.mjs';
import {createCloudflareReader} from './provider.mjs';
import {calgaryMidnight} from './clock.mjs';
import {pulseWithFootprint} from './integration.mjs';
const host='fixture.example', options={authorize:async()=>true,host,deliveryHost:'test.example',assets:{'index.html':'fixture'}};
const manual={source:'manual',host,days:7,recordedOn:'2026-09-03',countries:[{code:'FR',views:3},{code:'US',views:9}]};
const api={source:'cloudflare',host,days:30,recordedOn:'2026-10-03',from:'2026-09-03',through:'2026-10-02',sampled:true,metric:'page_views',hostScope:'exact',complete:true,hostViews:27,unknownViews:2,countries:[{code:'FR',views:5},{code:'JP',views:20}]};
function dbFixture(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(fs.readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
 return { prepare(query){return {bind(...args){return {run:()=>sqlite.prepare(query).run(...args),all:async()=>({results:sqlite.prepare(query).all(...args)})}}}},async batch(qs){sqlite.exec('BEGIN');try{const out=qs.map(q=>({meta:q.run()}));sqlite.exec('COMMIT');return out;}catch(e){sqlite.exec('ROLLBACK');throw e;}} };
}
test('Manual numbers only reconcile to listed-country denominator',()=>{
 const x=normalize(manual);assert.equal(x.knownCountryViews,12);assert.equal(x.hostViews,null);assert.equal(x.externalEstimate,null);
 const x2=summarize(x).snapshot;assert.deepEqual(x2.countries.map(c=>c.share),[75,25]);
 assert.throws(()=>normalize({...manual,hostViews:12}));assert.throws(()=>normalize({...manual,days:30}));
});
test('API dates, exact host scope, completeness, unknown counts, duplicates',()=>{
 const x=normalize(api);assert.equal(x.knownCountryViews,25);assert.equal(x.unknownViews,2);assert.equal(x.hostViews,27);
 for(const changes of [{complete:false},{hostViews:26},{hostScope:'prefix'},{from:'2026-09-04'},{sampled:undefined},{through:'2026-10-32'},{countries:[api.countries[0],api.countries[0]]}])assert.throws(()=>normalize({...api,...changes}));
 assert.throws(()=>normalize({...manual,countries:[{code:'ZZ',views:2}]}));
});
test('Internal and estimated external only with verified same-scope split',()=>{
 assert.equal(normalize(api).externalEstimate,null);
 assert.throws(()=>normalize({...api,internalViews:5}));
 assert.equal(normalize({...api,internalViews:5,internalVerified:true}).externalEstimate,22);
});
test('SQLite persistence is first-write-wins; comparisons and host isolation',async()=>{
 const db=dbFixture();assert.equal((await appendSnapshot(db,api)).inserted,true);
 assert.equal((await appendSnapshot(db,manual)).inserted,true);
 assert.equal((await appendSnapshot(db,manual)).inserted,false);
 assert.equal((await appendSnapshot(db,{...manual,countries:[{code:'DE',views:2}]})).inserted,false);
 await appendSnapshot(db,{...manual,host:'other.example',countries:[{code:'GB',views:2}]});
 const r=await readFootprint(db,host,30);assert.equal(r.cumulativeCountries,3);
 assert.equal(r.snapshot.countries.find(c=>c.code==='FR').firstRecordedOn,'2026-09-03');
 assert.deepEqual(r.newlyObserved.map(o=>o.code),['JP']);
 const no=await readFootprint(db,host,90);assert.equal(no.snapshot,null);assert.equal(no.cumulativeCountries,3);
 const archived=await readFootprint(db,host,7,{recordedOn:manual.recordedOn,source:'manual'});assert.equal(archived.snapshot.knownCountryViews,12);
});
test('Private routes deny before bindings; no writes, invalid ranges rejected and no-store',async()=>{
 const req=(path,method='GET')=>new Request('https://test.example'+path,{method});
 const db=dbFixture();
 assert.equal(await handleFootprint(req('/api/analytics'),options),null);
 assert.equal((await handleFootprint(req('/global-footprint/api?days=7'),{...options,authorize:null})).status,401);
 assert.equal((await handleFootprint(req('/global-footprint/api?days=7'),{...options,authorize:()=>{throw Error('bad credential');}})).status,401);
 assert.equal((await handleFootprint(req('/global-footprint/api?days=30','POST'),{...options,db})).status,405);
 assert.equal((await handleFootprint(req('/global-footprint/api?days=12'),{...options,db})).status,400);
 assert.equal((await handleFootprint(req('/global-footprint/api?days=7&source=manual'),{...options,db})).status,400);
 assert.equal((await handleFootprint(req('/global-footprint'),options)).status,308);
 assert.equal((await handleFootprint(req('/global-footprint/api?days=7'),options)).status,503);
 const r=await handleFootprint(req('/global-footprint/api?days=90'),{...options,db});
 assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal((await r.json()).snapshot,null);
});
test('Only the configured private HTTPS hostname can reach pages, modules, live data or archives',async()=>{
 let authorizations=0;
 const opts={...options,authorize:()=>{authorizations++;return true;}};
 const paths=['/global-footprint','/global-footprint/','/global-footprint/ui.mjs','/global-footprint/api?days=7','/global-footprint/api?days=7&date=2026-09-03&source=manual'];
 for(const origin of ['https://alternate.example','http://test.example','https://test.example:8443'])
   for(const path of paths)assert.equal((await handleFootprint(new Request(origin+path),opts)).status,404);
 assert.equal((await handleFootprint(new Request('https://test.example/global-footprint/'),{...opts,deliveryHost:undefined})).status,404);
 assert.equal(authorizations,0);
 for(const path of paths)assert.equal((await handleFootprint(new Request('https://test.example'+path),{...options,authorize:()=>false})).status,401);
 assert.equal((await handleFootprint(new Request('https://test.example/global-footprint/'),opts)).status,200);
 assert.equal(authorizations,1);
});
test('Capture accepts supported windows only, never manufactures history',async()=>{
 const db=dbFixture();
 const res=await captureWindows({db,host,now:new Date('2026-10-04T01:00:00Z'),readWindow:async({days})=>days===30?api:null});
 assert.deepEqual(res.map(x=>x.value?.status??x.value?.inserted),['unavailable',true,'unavailable','unavailable']);
 assert.equal(calgaryDate(new Date('2026-12-09T05:30:00Z')),'2026-12-08');
 assert.equal(calgaryDate(new Date('2026-07-01T05:30:00Z')),'2026-06-30');
});
test('Stale complete windows cannot claim a date; valid retry persists across a Calgary DST boundary',async()=>{
 const db=dbFixture(), now=new Date('2026-11-02T05:30:00Z');
 const fixture={...api,days:7,recordedOn:'2026-11-01',from:'2026-10-01',through:'2026-10-07'};
 const run=(row)=>captureWindows({db,host,now,readWindow:async({days,from,through,recordedOn,timeZone})=>{
   if(days!==7)return null;
   assert.deepEqual([from,through,recordedOn,timeZone],['2026-10-25','2026-10-31','2026-11-01','America/Edmonton']);
   return row;
 }});
 const stale=await run(fixture);
 assert.equal(stale[0].status,'rejected');assert.match(stale[0].reason.message,/Provider scope mismatch/);
 assert.equal((await readFootprint(db,host,7)).snapshot,null);
 const good=await run({...fixture,from:'2026-10-25',through:'2026-10-31'});
 assert.equal(good[0].value.inserted,true);
 assert.equal((await readFootprint(db,host,7)).snapshot.through,'2026-10-31');
});
test('New countries follow the selected snapshot date, including archives and empty windows',async()=>{
 const db=dbFixture();
 await appendSnapshot(db,manual);
 await appendSnapshot(db,{...api,days:7,recordedOn:'2026-09-10',from:'2026-09-03',through:'2026-09-09',hostViews:3,unknownViews:0,countries:[{code:'FR',views:3}]});
 const latest=await readFootprint(db,host,7);
 assert.equal(latest.newlyObservedOn,'2026-09-10');
 assert.deepEqual(latest.newlyObserved,[]);
 const past=await readFootprint(db,host,7,{recordedOn:manual.recordedOn,source:'manual'});
 assert.deepEqual(past.newlyObserved.map(o=>o.code),['FR','US']);
 const missing=await readFootprint(db,host,90);
 assert.equal(missing.newlyObservedOn,null);
 assert.deepEqual(missing.newlyObserved,[]);
});
test('Cumulative uses exact complete daily snapshots only, counts zero days, and reports gaps',async()=>{
 const db=dbFixture();
 const day=(from,recordedOn,code,views)=>({...api,days:1,from,through:from,recordedOn,hostViews:views,unknownViews:0,countries:views?[{code,views}]:[],sampled:false});
 await appendSnapshot(db,manual);
 await appendSnapshot(db,api);
 assert.equal((await readCumulative(db,host)).snapshot,null);
 const first=day('2026-10-04','2026-10-05','FR',3);
 await appendSnapshot(db,first);
 assert.equal((await appendSnapshot(db,first)).inserted,false);
 await appendSnapshot(db,day('2026-10-05','2026-10-06','FR',0));
 await appendSnapshot(db,{...day('2026-10-07','2026-10-08','JP',7),hostViews:9,unknownViews:2});
 await appendSnapshot(db,{...day('2026-10-04','2026-10-05','DE',71),host:'elsewhere.example'});
 const r=await readCumulative(db,host), s=r.snapshot;
 assert.equal(r.cumulativeCountries,3);
 assert.deepEqual([s.from,s.through,s.coveredDays,s.gapDays,s.knownCountryViews,s.unknownViews,s.hostViews,s.internalViews],
  ['2026-10-04','2026-10-07',3,1,10,2,12,null]);
 assert.deepEqual(s.countries.map(({code,share})=>[code,share]),[['JP',70],['FR',30]]);
 const req=(q)=>new Request('https://test.example/global-footprint/api?days='+q);
 assert.equal((await handleFootprint(req('total'),{...options,db})).status,200);
 assert.equal((await handleFootprint(req('total&date=2026-10-05&source=cloudflare'),{...options,db})).status,400);
 assert.equal((await handleFootprint(req('1'),{...options,db})).status,400);
 assert.equal((await handleFootprint(req('total'),{...options,db,authorize:()=>false})).status,401);
});
test('Cumulative capture requests the previous complete Calgary day and does not double-count retries',async()=>{
 const db=dbFixture(), now=new Date('2026-11-03T19:30:00Z');
 const cfg={db,host,now,readWindow:async({host,days,from,through,recordedOn})=>{
  if(days!==1)return null;
  assert.deepEqual([from,through,recordedOn],['2026-11-02','2026-11-02','2026-11-03']);
  return {...api,host,days,from,through,recordedOn};
 }};
 assert.equal((await captureWindows(cfg)).at(-1).value.inserted,true);
 assert.equal((await captureWindows(cfg)).at(-1).value.inserted,false);
 assert.equal((await readCumulative(db,host)).snapshot.hostViews,27);
});
test('Cumulative archive streams beyond both the regular display cap and a daily read page',async()=>{
 const db=dbFixture(), stamp=i=>new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
 for(let i=0;i<130;i++)await appendSnapshot(db,{...api,days:1,from:stamp(i),through:stamp(i),recordedOn:stamp(i+1)});
 const {snapshot}=await readCumulative(db,host);
 assert.deepEqual([snapshot.from,snapshot.through,snapshot.coveredDays,snapshot.gapDays,snapshot.hostViews],
  [stamp(0),stamp(129),130,0,27*130]);
});
test('Overview links to the private footprint while original markup and routes stay intact',async()=>{
 const original='<html><body><header><h1>Legacy PULSE</h1></header><section id="existing-chart">Trend and referrals</section></body></html>';
 const legacy=async(req)=>{
   const p=new URL(req.url).pathname;
   return p==='/api/analytics'?Response.json({summary:{visits:5}})
     :new Response(original,{headers:{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'self'; style-src 'self' 'unsafe-inline'",etag:'old'}});
 };
 const opts={...options,legacyFetch:legacy};
 const r=await pulseWithFootprint(new Request('https://test.example/'),{},{},opts);
 const html=await r.text();
 assert.equal(html.replace(/<p style="margin:0[^]*?<\/p>/,''),original);
 assert.match(html,/href="\/global-footprint\//);
 assert.equal(r.headers.get('etag'),null);
 assert.match(r.headers.get('content-security-policy'),/default-src/);
 assert.equal(r.headers.get('cache-control'),'private, no-store');
 for(const [url,authorize] of [['https://test.example/',()=>false],['https://alternate.example/',()=>true],['https://test.example/unrelated',()=>true]]){
  const r=await pulseWithFootprint(new Request(url),{},{},{...opts,authorize});
  assert.equal(await r.text(),original);
 }
 const api=await pulseWithFootprint(new Request('https://test.example/api/analytics?days=7'),{},{},opts);
 assert.deepEqual(await api.json(),{summary:{visits:5}});
 const denied=await pulseWithFootprint(new Request('https://test.example/global-footprint/'),{},{},{...opts,authorize:()=>false,legacyFetch:()=>{throw Error('Unexpected fallback');}});
 assert.equal(denied.status,401);
});
test('Five complete locale packs; map contains tested regions and continent classifiers',()=>{
 const ref=Object.keys(L.en);
 for(const pack of Object.values(L)){assert.deepEqual(Object.keys(pack),ref);assert(ref.every(k=>pack[k]));}
 for(const code of ['US','BR','FR','CN','NZ'])assert(world.some(([c,path])=>c===code&&path.length>0)&&continents[code]);
});

test('Cloudflare reader uses exact-host UTC half-open bounds across the Alberta time change, with sampling and reconciliation',async()=>{
 const responses=[], a={host,days:1,from:'2026-11-01',through:'2026-11-01',recordedOn:'2026-11-02',timeZone:'America/Edmonton'};
 const cap={enabled:true,maxPageSize:1000,maxDuration:86400*90,notOlderThan:86400*95};
 const payload=data=>Response.json({data:{viewer:{accounts:[data]}}});
 const rows=[{count:8,avg:{sampleInterval:1},dimensions:{countryName:'Canada'}},{count:2,avg:{sampleInterval:2},dimensions:{countryName:'ZZ'}}];
 const fetcher=async(url,init)=>{
   assert.equal(url,'https://api.cloudflare.com/client/v4/graphql');assert.equal(init.redirect,'manual');
   const req=JSON.parse(init.body);responses.push(req);
   if(req.query.includes('FootprintSettings'))return payload({settings:{rumPageloadEventsAdaptiveGroups:cap}});
   return payload({totals:[{count:10,avg:{sampleInterval:1}}],countries:rows});
 };
 const read=createCloudflareReader({account:'fixture',token:'fixture',expectedHost:host,fetcher,now:()=>new Date('2026-11-02T20:00Z')});
 let redirects=0;
 const redirected=createCloudflareReader({account:'fixture',token:'fixture',expectedHost:host,now:()=>new Date('2026-11-02T20:00Z'),fetcher:async(url,init)=>{
  redirects++;assert.equal(url,'https://api.cloudflare.com/client/v4/graphql');assert.equal(init.redirect,'manual');
  return new Response(null,{status:307,headers:{Location:'https://unexpected.example/'}});
 }});
 assert.equal(await redirected(a),null);assert.equal(redirects,1);
 assert.equal(await read({...a,host:'wrong.example'}),null);assert.equal(responses.length,0);
 const r=await read(a);
 assert.deepEqual(responses[1].variables,{account:'fixture',host,start:'2026-11-01T06:00:00.000Z',end:'2026-11-02T06:00:00.000Z',limit:256});
 assert.match(responses[1].query,/datetime_lt:\$end/);assert.match(responses[1].query,/bot:0/);
 assert.equal(r.sampled,true);assert.equal(r.unknownViews,2);assert.equal(r.hostViews,10);
 assert.deepEqual(r.countries,[{code:'CA',views:8}]);
 assert.equal(calgaryDate(new Date('2026-12-09T06:30:00Z')),'2026-12-09');
 assert.equal(calgaryMidnight('2026-03-08').toISOString(),'2026-03-08T07:00:00.000Z');
 assert.equal(calgaryMidnight('2026-03-09').toISOString(),'2026-03-09T06:00:00.000Z');
 rows[1].count=1;assert.equal(await read(a),null);
 rows[1].count=2;rows[1].dimensions.countryName='not-a-country';assert.equal(await read(a),null);
 assert.equal(responses.filter(x=>x.query.includes('FootprintSettings')).length,1);
});
test('Cloudflare reader avoids out-of-retention, still settling, empty and capped results',async()=>{
 const a={host,days:7,from:'2026-12-01',through:'2026-12-07',recordedOn:'2026-12-08',timeZone:'America/Edmonton'};
 const row={count:1,avg:{sampleInterval:1},dimensions:{countryName:'CA'}};
 const make=(cap,payload,date='2026-12-08T20:00Z')=>{
  const calls=[];
  const read=createCloudflareReader({account:'fixture',token:'fixture',expectedHost:host,now:()=>new Date(date),fetcher:async(_url,init)=>{
   const req=JSON.parse(init.body);calls.push(req);
   const data=req.query.includes('FootprintSettings')?{settings:{rumPageloadEventsAdaptiveGroups:cap}}:payload;
   return Response.json({data:{viewer:{accounts:[data]}}});
  }});
  return [read,calls];
 };
 const cap={enabled:true,maxPageSize:2,maxDuration:86400*30,notOlderThan:86400*30};
 const totals=[{count:2,avg:{sampleInterval:1}}];
 for(const [limit,data,callsExpected] of [
   [{...cap,notOlderThan:86400*7},{totals,countries:[row]},1],
   [cap,{totals:[],countries:[]},2],
   [cap,{totals,countries:[row,{...row,dimensions:{countryName:'US'}}]},2]
 ]){const [read,calls]=make(limit,data);assert.equal(await read(a),null);assert.equal(calls.length,callsExpected);}
 const [early,calls]=make(cap,{totals,countries:[row]},'2026-12-08T08:00Z');assert.equal(await early(a),null);assert.equal(calls.length,0);
});

test('Access verifier requires a real trusted RS256 signature, exact app and owner, and a current expiry',async()=>{
 const issuer='https://fixture.cloudflareaccess.com', audience='app-aud', ownerEmail='owner@fixture.example', time=2000000000000;
 const {publicKey,privateKey}=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...(await crypto.subtle.exportKey('jwk',publicKey)),kid:'fixture-key',alg:'RS256',use:'sig'};
 let requests=0;
 const authorize=createAccessAuthorizer({issuer,audience,ownerEmail,now:()=>time,fetcher:async(url,opts)=>{
   requests++;assert.equal(url.href,issuer+'/cdn-cgi/access/certs');assert.equal(opts.redirect,'manual');return Response.json({keys:[jwk]});
 }});
 const req=(jwt)=>new Request('https://private.example/',jwt?{headers:{'cf-access-jwt-assertion':jwt}}:undefined);
 const b=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
 const fields={iss:issuer,aud:[audience],email:ownerEmail,type:'app',iat:time/1000-30,exp:time/1000+30};
 async function sign(overrides={},headers={}){
  const value=b({alg:'RS256',kid:'fixture-key',...headers})+'.'+b({...fields,...overrides});
  const s=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',privateKey,new TextEncoder().encode(value));
  return value+'.'+Buffer.from(s).toString('base64url');
 }
 const trusted=await sign();
 assert.equal(await authorize(req()),false);
 for(const c of [{email:'another@fixture.example'},{aud:['different']},{iss:'https://other.cloudflareaccess.com'},{exp:time/1000},{type:'service'},{nbf:time/1000+5}])assert.equal(await authorize(req(await sign(c))),false);
 assert.equal(requests,0);
 let redirects=0;
 const redirected=createAccessAuthorizer({issuer,audience,ownerEmail,now:()=>time,fetcher:async(url,opts)=>{
   redirects++;assert.equal(url.href,issuer+'/cdn-cgi/access/certs');assert.equal(opts.redirect,'manual');
   return new Response(null,{status:307,headers:{Location:'https://unexpected.example/'}});
 }});
 assert.equal(await redirected(req(trusted)),false);assert.equal(redirects,1);
 assert.equal(await authorize(req(trusted)),true);
 const cookieReq=jwt=>new Request('https://private.example/',{headers:{cookie:'other=1; CF_Authorization='+jwt}});
 assert.equal(await authorize(cookieReq(trusted)),true);
 assert.equal(await authorize(cookieReq(trusted+'; CF_Authorization='+trusted)),false);
 const [h,p,sig]=trusted.split('.');assert.equal(await authorize(req(h+'.'+p+'.'+(sig[0]==='A'?'B':'A')+sig.slice(1))),false);
 assert.equal(await authorize(req(await sign({}, {alg:'none'}))),false);
 assert.equal(requests,1);
});

test('Worker candidate preserves unrelated routes and leaves capture disabled by default',async()=>{
 let legacyCalls=0, schedulerCalls=0;
 const worker=makePulseWorker({legacy:{fetch(){legacyCalls++;return new Response('legacy');},scheduled(){schedulerCalls++;}},assets:options.assets});
 const env={GF_DB:dbFixture(),GF_DELIVERY_HOST:'test.example',RUNLU_HOST:host};
 assert.equal(await (await worker.fetch(new Request('https://test.example/garden-feed'),env,{})).text(),'legacy');
 assert.equal((await worker.fetch(new Request('https://test.example/global-footprint/'),env,{})).status,401);
 assert.equal((await worker.fetch(new Request('https://wrong.example/global-footprint/'),env,{})).status,404);
 assert.equal(legacyCalls,1);
 await worker.scheduled({scheduledTime:Date.now()},{...env,GF_CAPTURE_ENABLED:'false'},{});
 assert.equal(schedulerCalls,1);
 assert.equal((await readFootprint(env.GF_DB,host,7)).snapshot,null);
});

test('Worker trusts only runtime-verified exact application and owner, never user-supplied identity headers',async()=>{
 const worker=makePulseWorker({legacy:{fetch(){return new Response('old');}},assets:options.assets});
 const env={GF_DELIVERY_HOST:'test.example',GF_ACCESS_AUD:'app-good',GF_OWNER_EMAIL:'Owner@example.test',
  GF_ACCESS_ISSUER:'https://fixture.cloudflareaccess.com',RUNLU_HOST:host};
 const req=new Request('https://test.example/global-footprint/',{headers:{'Cf-Access-Authenticated-User-Email':'Owner@example.test'}});
 assert.equal((await worker.fetch(req,env,{})).status,401);
 assert.equal((await worker.fetch(req,env,{access:{aud:'wrong',getIdentity:async()=>({email:'Owner@example.test'})}})).status,401);
 assert.equal((await worker.fetch(req,env,{access:{aud:'app-good',getIdentity:async()=>({email:'other@example.test'})}})).status,401);
 assert.equal((await worker.fetch(req,env,{access:{aud:'app-good',getIdentity:async()=>({email:'owner@example.test'})}})).status,200);
 assert.equal((await worker.fetch(new Request('https://alternate.example/global-footprint/'),env,{access:{aud:'app-good',getIdentity:async()=>({email:'owner@example.test'})}})).status,404);
});
