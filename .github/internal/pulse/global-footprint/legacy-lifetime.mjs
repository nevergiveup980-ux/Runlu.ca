// Read-only repair for the original private PULSE overview; not the Global Footprint archive.
const ENDPOINT='https://api.cloudflare.com/client/v4/graphql', DAY=86400000;
const DATASET='rumPageloadEventsAdaptiveGroups';
const fields={
 trend:['date','requestPath'],pages:['requestPath'],countries:['countryName'],
 browsers:['userAgentBrowser'],devices:['deviceType'],referrers:['refererHost']
};
const safeInt=n=>Number.isSafeInteger(n)&&n>=0;
function requireInt(n){if(!safeInt(n))throw Error('Invalid lifetime count');return n;}
const add=(a,b)=>requireInt(requireInt(a)+requireInt(b));
const asIso=n=>new Date(n).toISOString();
const SETTINGS=`query RunluLifetimeLimits($accountTag:String!){viewer{accounts(filter:{accountTag:$accountTag}){settings{${DATASET}{enabled maxDuration notOlderThan maxPageSize}}}}}`;
export function planLifetimeSlices({start,end,notOlderThan,maxDuration}){
 const a=+start,b=+end;
 if(!Number.isFinite(a)||!Number.isFinite(b)||a>=b||!safeInt(notOlderThan)||notOlderThan===0||!safeInt(maxDuration)||maxDuration===0)throw Error('Invalid lifetime bounds');
 const retained=b-notOlderThan*1000+60000;
 const effectiveStart=Math.max(a,a<retained?Math.ceil(retained/DAY)*DAY:a);
 const duration=Math.min(60*DAY,maxDuration*1000);
 const slices=[];
 for(let cursor=effectiveStart;cursor<b;){
   const next=Math.min(b,Math.floor((cursor+duration)/DAY)*DAY>cursor?Math.floor((cursor+duration)/DAY)*DAY:cursor+duration);
   if(next<=cursor||slices.length>=32)throw Error('Lifetime slice limit exceeded');
   slices.push({start:asIso(cursor),end:asIso(next)});cursor=next;
 }
 if(!slices.length)throw Error('No retained lifetime data');
 return {slices,effectiveStart:asIso(effectiveStart),retentionLimited:effectiveStart!==a};
}
function pageCap(query,maxSize){
 const result={};
 for(const section of ['totals',...Object.keys(fields),'firstSeen']){
   const re=new RegExp('('+section+':\\s*'+DATASET+'\\(\\s*limit:\\s*)(\\d+)');
   const match=query.match(re);if(!match)throw Error('Unexpected lifetime query');
   const limit=Math.min(Number(match[2]),maxSize);
   result[section]=limit;query=query.replace(re,(_,pre)=>pre+limit);
 }
 return {query,limits:result};
}
export async function readLifetimeSegments({account,token,host,start,end,query,fetcher=(input,init)=>globalThis.fetch(input,init)}){
 if(!account||!token||!host||typeof query!=='string')throw Error('Missing lifetime configuration');
 async function graph(document,vars){
   // Some Worker APIs require the runtime receiver. A portable timeout avoids a runtime-only static method.
   const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),12000);
   try{
     const r=await fetcher(ENDPOINT,{method:'POST',redirect:'manual',
       headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},
       signal:controller.signal,body:JSON.stringify({query:document,variables:{accountTag:account,...vars}})});
     // A 3xx is rejected here, without sending the analytics token to a redirected destination.
     if(!r.ok)throw Error('Lifetime provider request failed');
     const p=await r.json(), list=p?.data?.viewer?.accounts;
     if(p?.errors?.length||!Array.isArray(list)||list.length!==1)throw Error('Lifetime data unavailable');
     return list[0];
   }finally{clearTimeout(timeout);}
 }
 const flags=(await graph(SETTINGS,{}))?.settings?.[DATASET];
 if(!flags?.enabled||!safeInt(flags.maxPageSize)||flags.maxPageSize<2)throw Error('Lifetime dataset unavailable');
 const {slices,effectiveStart,retentionLimited}=planLifetimeSlices({start,end,...flags});
 // Half-open intervals: the event at a boundary belongs only to the later slice.
 const halfOpen=query.replaceAll('datetime_leq: $end','datetime_lt: $end').replaceAll('count sum { visits }','count sum { visits } avg { sampleInterval }');
 if(halfOpen.includes('datetime_leq')||!halfOpen.includes('datetime_lt: $end'))throw Error('Unsafe lifetime query');
 const {query:bounded,limits}=pageCap(halfOpen,flags.maxPageSize);
 const combined=Object.fromEntries(Object.keys(fields).map(k=>[k,new Map()]));
 let views=0,visits=0,firstSeen=null,sampled=false;
 const addRow=row=>{
   const count=requireInt(row?.count), visits=requireInt(row?.sum?.visits);
   const s=row?.avg?.sampleInterval;
   if(count>0&&(typeof s!=='number'||!Number.isFinite(s)||s<1))throw Error('Missing sampling metadata');
   sampled ||= s>1;
   return {count,visits};
 };
 for(const slice of slices){
   const data=await graph(bounded,{...slice,host});
   if(!Array.isArray(data?.totals)||data.totals.length>1||!Array.isArray(data.firstSeen)||data.firstSeen.length>1)throw Error('Invalid lifetime segment');
   const row=data.totals[0];
   if(row){const r=addRow(row);views=add(views,r.count);visits=add(visits,r.visits);}
   const day=data.firstSeen[0]?.dimensions?.date;
   const low=slice.start.slice(0,10),high=asIso(Date.parse(slice.end)-1).slice(0,10);
   const inSlice=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=low&&d<=high;
   if((row?.count>0&&!inSlice(day))||(!row?.count&&day))throw Error('Lifetime dates do not reconcile');
   if(day&&(!firstSeen||day<firstSeen))firstSeen=day;
   for(const [section,keys] of Object.entries(fields)){
     const rows=data[section];
     if(!Array.isArray(rows)||rows.length>=limits[section]||(!row?.count&&rows.length))throw Error('Lifetime detail unavailable or capped');
     const seen=new Set();
     for(const row of rows){
       const dimension=keys.map(k=>row?.dimensions?.[k]);
       if(!row?.dimensions||dimension.some(v=>v!=null&&typeof v!=='string')||(section==='trend'&&!inSlice(dimension[0])))throw Error('Invalid lifetime dimension');
       const key=JSON.stringify(dimension);
       if(seen.has(key))throw Error('Duplicate lifetime dimension');
       seen.add(key);
       const r=addRow(row), old=combined[section].get(key)??{count:0,sum:{visits:0},dimensions:row.dimensions};
       old.count=add(old.count,r.count);old.sum.visits=add(old.sum.visits,r.visits);
       combined[section].set(key,old);
     }
   }
 }
 return {
   account:{totals:[{count:views,sum:{visits}}],firstSeen:firstSeen?[{dimensions:{date:firstSeen}}]:[],
     ...Object.fromEntries(Object.entries(combined).map(([k,v])=>[k,[...v.values()]]))},
   coveredFrom:effectiveStart,coveredThrough:asIso(+end),segments:slices.length,retentionLimited,sampled
 };
}

// Stage only against the exact 2026-10-27 legacy bundle hash, checked by the release builder.
export function stageLegacyLifetime(source){
 const a=source.indexOf('async function fetchLifetime(env) {'), b=source.indexOf('__name(fetchLifetime, "fetchLifetime");',a);
 if(a<0||b<a)throw Error('Unexpected legacy lifetime entry point');
 let block=source.slice(a,b);
 const start=block.indexOf('  const response = await fetch(GRAPHQL_ENDPOINT3, {'), end=block.indexOf('  const totalRow =');
 if(start<0||end<start||!block.includes('windowLabel: "All available history"')||!block.includes('note: `All-time public-facing'))throw Error('Unexpected legacy lifetime source');
 block=block.slice(0,start)+`  const lifetime = await readLifetimeSegments({
    account: env.CF_ACCOUNT_ID, token: env.CF_ANALYTICS_TOKEN, host, start, end, query: LIFETIME_QUERY
  });
  const {account} = lifetime;
`+block.slice(end);
 block=block.replace('  const pageViews = Math.max(0, rawPageViews - internalPageViews);','  if (internalPageViews > rawPageViews) throw new Error("Lifetime internal counts do not reconcile");\n  const pageViews = rawPageViews - internalPageViews;')
 .replace('      start: start.toISOString(),','      start: lifetime.coveredFrom,\n      coverageSegments: lifetime.segments,\n      retentionLimited: lifetime.retentionLimited,\n      sampled: lifetime.sampled,')
 .replace('      windowLabel: "All available history",','      windowLabel: lifetime.retentionLimited ? "Available history (retention limited)" : "All available history",')
 .replace('    note: `All-time public-facing','    note: `Available since ${lifetime.coveredFrom.slice(0, 10)}. ${lifetime.retentionLimited ? "Earlier days are outside provider retention and are not counted. " : ""}${lifetime.sampled ? "Includes sampled Cloudflare estimates. " : ""}All-time public-facing');
 return "import {readLifetimeSegments} from './legacy-lifetime.mjs';\n"+source.slice(0,a)+block+source.slice(b);
}
