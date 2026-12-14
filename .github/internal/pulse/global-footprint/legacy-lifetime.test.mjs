import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planLifetimeSlices,readLifetimeSegments,stageLegacyLifetime} from './legacy-lifetime.mjs';
const D=86400, MS=D*1000, host='fixture.example';
const cap={enabled:true,maxDuration:93*D,notOlderThan:184*D,maxPageSize:10000};
const sections={totals:1,trend:5000,pages:500,countries:100,browsers:100,devices:100,referrers:100,firstSeen:1};
const query='query fixture { '+Object.entries(sections).map(([n,k])=>n+': rumPageloadEventsAdaptiveGroups(limit: '+k+',filter:{datetime_leq: $end}) { count sum { visits } }').join(' ')+' }';
const envelope=x=>Response.json({data:{viewer:{accounts:[x]}}});
const opts={account:'fixture',token:'fixture',host,start:new Date('2026-08-01T00:00Z'),end:new Date('2026-12-09T04:00Z'),query};
const sample=(start,count=3,interval=1)=>{
 const day=start.slice(0,10);
 const row=(d)=>({count,sum:{visits:count-1},avg:{sampleInterval:interval},dimensions:d});
 return {totals:[row({})],firstSeen:[{dimensions:{date:day}}],
  trend:[row({date:day,requestPath:'/'})],pages:[row({requestPath:'/'})],countries:[row({countryName:'CA'})],
  browsers:[row({userAgentBrowser:'Safari'})],devices:[row({deviceType:'mobile'})],referrers:[row({refererHost:''})]};
};
test('130 days split into exact contiguous slices without overlap or pretending 90 days is lifetime',()=>{
 const p=planLifetimeSlices({...opts,...cap});
 assert.equal(p.effectiveStart,opts.start.toISOString());assert.equal(p.slices.at(-1).end,opts.end.toISOString());
 assert.equal(p.slices.length,3);assert(!p.retentionLimited);
 assert(p.slices.every((r,i)=>Date.parse(r.end)-Date.parse(r.start)<=60*MS&&(!i||p.slices[i-1].end===r.start)));
});
test('Retention cut, reduced provider windows, and invalid horizons',()=>{
 const x=planLifetimeSlices({...opts,...cap,start:new Date('2025-01-01Z'),maxDuration:14*D});
 assert(x.retentionLimited);assert(Date.parse(x.effectiveStart)>+opts.end-184*MS);
 assert(x.slices.every(r=>Date.parse(r.end)-Date.parse(r.start)<=14*MS));
 assert.throws(()=>planLifetimeSlices({...opts,...cap,start:opts.end}));
});
test('Exact host, half-open filter, deduplicated dimensions, retained first seen and estimates',async()=>{
 let i=0;
 const r=await readLifetimeSegments({...opts,fetcher:async(_url,init)=>{
  assert.equal(init.redirect,'manual');
  const q=JSON.parse(init.body);
  if(q.query.includes('LifetimeLimits'))return envelope({settings:{rumPageloadEventsAdaptiveGroups:cap}});
  assert.match(q.query,/datetime_lt:/);assert(!q.query.includes('datetime_leq'));
  assert.equal(q.variables.host,host);assert.match(q.query,/sampleInterval/);
  return envelope(sample(q.variables.start,++i, i===2?10:1));
 }});
 assert(r.sampled);assert.equal(r.segments,3);assert.equal(r.account.totals[0].count,6);
 assert.equal(r.account.totals[0].sum.visits,3);assert.equal(r.account.pages.length,1);
 assert.equal(r.account.pages[0].count,6);assert.equal(r.account.countries[0].count,6);
 assert.equal(r.account.trend.length,3);assert.equal(r.account.firstSeen[0].dimensions.date,'2026-08-01');
});
test('Failure, capped dimensions, inconsistent metadata and out-of-slice dates are not shown as a complete total',async()=>{
 for(const error of ['network','cap','metadata','date']){
  let i=0;
  await assert.rejects(()=>readLifetimeSegments({...opts,fetcher:async(_url,init)=>{
   const q=JSON.parse(init.body);
   if(q.query.includes('LifetimeLimits'))return envelope({settings:{rumPageloadEventsAdaptiveGroups:{...cap,maxPageSize:error==='cap'?2:10000}}});
   i++;const r=sample(q.variables.start);
   if(i===2&&error==='network')return new Response(null,{status:503});
   if(i===2&&error==='cap')r.pages.push({...r.pages[0],dimensions:{requestPath:'/more'}});
   if(i===2&&error==='metadata')delete r.totals[0].avg;
   if(i===2&&error==='date')r.trend[0].dimensions.date='2000-01-01';
   return envelope(r);
  }}));
 }
});
test('Unexpected deployed legacy source cannot be rewired accidentally',()=>{
 assert.throws(()=>stageLegacyLifetime('async function fetchLifetime(env) {}'));
});

test('Default outbound fetch keeps the Worker global receiver and uses a request signal',async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=function(_url,init){
  assert.equal(this,globalThis);
  assert.equal(init.signal instanceof AbortSignal,true);
  const q=JSON.parse(init.body);
  return Promise.resolve(
   q.query.includes('LifetimeLimits')?envelope({settings:{rumPageloadEventsAdaptiveGroups:cap}}):envelope(sample(q.variables.start))
  );
 };
 try{const r=await readLifetimeSegments(opts);assert.equal(r.account.totals[0].count,9);}
 finally{globalThis.fetch=original;}
});

test('Older Worker redirect modes are supported and a redirect never resends credentials',async()=>{
 let calls=0;
 await assert.rejects(()=>readLifetimeSegments({...opts,fetcher:async(_url,init)=>{
   calls++;
   if(init.redirect==='error')throw new TypeError('redirect error is not supported');
   assert.equal(init.redirect,'manual');
   return new Response(null,{status:307,headers:{Location:'https://elsewhere.example/'}});
 }}),/Lifetime provider request failed/);
 assert.equal(calls,1);
});
