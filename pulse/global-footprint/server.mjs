// Import into the existing private Worker, not as a public standalone deployment.
import { summarize, cumulativeFootprint, CAPTURE_WINDOWS, WINDOWS, validDate, normalize } from './data.mjs';
const P='/global-footprint';
const head={'cache-control':'private, no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow'};
const json=(data,status=200)=>Response.json(data,{status,headers:head});
const S={query:'SELECT payload FROM gf_snapshots WHERE host=? AND days=? ORDER BY recorded_on DESC, source ASC, id ASC LIMIT 90',
 at:'SELECT payload FROM gf_snapshots WHERE host=? AND days=? AND recorded_on=? AND source=? LIMIT 1',
 daily:"SELECT payload, recorded_on FROM gf_snapshots WHERE host=? AND days=1 AND source='cloudflare' AND recorded_on>? ORDER BY recorded_on LIMIT 128",
 first:'SELECT code, first_recorded_on FROM gf_observations WHERE host=? ORDER BY first_recorded_on, code',
 append:'INSERT OR IGNORE INTO gf_snapshots(id,host,days,recorded_on,source,payload) VALUES(?,?,?,?,?,?)'};
export function calgaryDate(t) {
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Edmonton',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(t).map(({type,value})=>[type,value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
export async function appendSnapshot(db,input) {
 const s=normalize(input);
 // One immutable API aggregate per host, date, and window; manual evidence never overwrites it.
 const id=[s.host,s.recordedOn,s.days,s.source].join(':');
 const payload=JSON.stringify(s);
 const batch=[db.prepare(S.append).bind(id,s.host,s.days,s.recordedOn,s.source,payload)];
 // SQLite/D1 bind and transaction limits: observations in one aggregate statement instead of one query per row.
 if(s.countries.length){
   batch.push(db.prepare(`INSERT INTO gf_observations(host,code,first_recorded_on)
     SELECT s.host, json_extract(c.value,'$.code'), s.recorded_on
     FROM gf_snapshots s JOIN json_each(s.payload,'$.countries') c
     WHERE s.id=? AND s.payload=? AND json_extract(c.value,'$.views')>0
     ON CONFLICT(host,code) DO UPDATE SET first_recorded_on=min(first_recorded_on,excluded.first_recorded_on)`).bind(id,payload));
 }
 const result=await db.batch(batch);
 return {id,inserted:result[0].meta.changes===1};
}
export async function readFootprint(db,host,days,archive=null){
 const [r,o]=await Promise.all([db.prepare(S.query).bind(host,days).all(),db.prepare(S.first).bind(host).all()]);
 const snapshots=r.results.map(x=>JSON.parse(x.payload));
 const archived=archive?await db.prepare(S.at).bind(host,days,archive.recordedOn,archive.source).all():null;
 const chosen=archive?(archived.results[0]?JSON.parse(archived.results[0].payload):null):(snapshots[0]??null);
 const observed=o.results.map(x=>({code:x.code,recordedOn:x.first_recorded_on}));
 return summarize(chosen,observed,snapshots.map(x=>({recordedOn:x.recordedOn,source:x.source})));
}
export async function readCumulative(db,host){
 async function* daily(){
   for(let cursor='';;){
     const {results}=await db.prepare(S.daily).bind(host,cursor).all();
     for(const row of results)yield JSON.parse(row.payload);
     if(results.length<128)break;
     cursor=results.at(-1).recorded_on;
   }
 }
 const [snapshot,{results}]=await Promise.all([cumulativeFootprint(host,daily()),db.prepare(S.first).bind(host).all()]);
 return summarize(snapshot,results.map(x=>({code:x.code,recordedOn:x.first_recorded_on})));
}
// Call from the already-authorized Worker route. An explicit authorization function remains mandatory.
export async function handleFootprint(request,{authorize,db,host,deliveryHost,assets}){
 const url=new URL(request.url); if(url.pathname!==P&&!url.pathname.startsWith(P+'/'))return null;
 // Delivery hostname is independent of the website host being measured.
 if(!deliveryHost || url.protocol!=='https:' || url.host!==deliveryHost)return json({error:'not_found'},404);
 try{if(typeof authorize!=='function'||!await authorize(request))return json({error:'unauthorized'},401);}catch{return json({error:'unauthorized'},401);}
 if(request.method!=='GET')return json({error:'method_not_allowed'},405);
 if(url.pathname===P)return new Response(null,{status:308,headers:{...head,location:P+'/'}});
 if(url.pathname===P+'/')return new Response(assets?.['index.html']??'',{status:assets?.['index.html']?200:503,headers:{...head,'content-type':'text/html; charset=utf-8'}});
 if(url.pathname===P+'/api'){
   const window=url.searchParams.get('days'), total=window==='total', days=Number(window);if(!total&&!WINDOWS.includes(days))return json({error:'invalid_window'},400);
   if(!db||!host)return json({error:'not_configured'},503);
   const recordedOn=url.searchParams.get('date'), source=url.searchParams.get('source');
   if(total&&(recordedOn!==null||source!==null))return json({error:'invalid_snapshot'},400);
   if((recordedOn!==null||source!==null)&&(!validDate(recordedOn)||!['manual','cloudflare'].includes(source)))return json({error:'invalid_snapshot'},400);
   try{return json(total?await readCumulative(db,host):await readFootprint(db,host,days,recordedOn?{recordedOn,source}:null));}catch{return json({error:'unavailable'},503);}
 }
 const name=url.pathname.slice(P.length+1);
 if(['ui.mjs','world.mjs','data.mjs','strings.mjs'].includes(name)&&assets?.[name])return new Response(assets[name],{headers:{...head,'content-type':'text/javascript; charset=utf-8'}});
 return json({error:'not_found'},404);
}
// Call from an existing authorized schedule only after the exact provider adapter is verified.
// Adapter returns null for unsupported windows. No end-user endpoint writes historical data.
// Shift date-only Gregorian labels; do not subtract 24 hours from local instants across DST.
const shiftDate=(date,days)=>new Date(Date.parse(date)+days*86400000).toISOString().slice(0,10);
export async function captureWindows({db,host,readWindow,now=new Date()}){
 const recordedOn=calgaryDate(now);
 return Promise.allSettled(CAPTURE_WINDOWS.map(async days=>{
   const from=shiftDate(recordedOn,-days), through=shiftDate(recordedOn,-1);
   const s=await readWindow({host,days,recordedOn,timeZone:'America/Edmonton',from,through});
   if(!s)return {days,status:'unavailable'};
   if(s.source!=='cloudflare' || s.from!==from || s.through!==through || s.host!==host || s.days!==days || s.recordedOn!==recordedOn)throw Error('Provider scope mismatch');
   return {days,...await appendSnapshot(db,s)};
 }));
}
