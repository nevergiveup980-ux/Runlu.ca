export const WINDOWS=[7,30,90];
export function validDate(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;}
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const codeOk=x=>typeof x==='string'&&/^[A-Z]{2}$/.test(x)&&!['XX','ZZ'].includes(x);
export const pct=(n,d)=>d?100*n/d:null;
export function normalize(s){
 if(!s||!WINDOWS.includes(s.days)||!validDate(s.recordedOn)||!['manual','cloudflare'].includes(s.source)
 ||typeof s.host!=='string'||!/^([a-z0-9-]+\.)+[a-z0-9-]+$/.test(s.host)||!Array.isArray(s.countries)||s.countries.length>249) throw Error('Invalid snapshot');
 const manual=s.source==='manual';
 const reportedContinents=manual?s.reportedContinents??null:null;
 if(reportedContinents!==null&&(!integer(reportedContinents)||reportedContinents>7))throw Error('Invalid reported continents');
 const unknown=s.unknownViews??null, hostViews=s.hostViews??null;
 const counts=new Map();
 for(const r of s.countries){
   if(!codeOk(r.code)||!integer(r.views)||counts.has(r.code))throw Error('Invalid/duplicate country row');
   counts.set(r.code,r.views);
 }
 const rows=Array.from(counts,([code,views])=>({code,views})).filter(r=>r.views>0).sort((a,b)=>a.code.localeCompare(b.code));
 const known=rows.reduce((n,r)=>n+r.views,0);
 if(!integer(known)||[unknown,hostViews].some(v=>v!==null&&!integer(v)))throw Error('Invalid total');
 if(manual&&(s.days!==7||hostViews!==null||unknown!==null||s.internalViews!=null||s.sampled!=null||s.from!=null||s.through!=null))throw Error('Manual screenshot cannot be promoted to verified scope');
 if(!manual){
   if(s.complete!==true||!validDate(s.from)||!validDate(s.through)||s.through>s.recordedOn||Math.round((Date.parse(s.through)-Date.parse(s.from))/864e5)+1!==s.days
   ||typeof s.sampled!=='boolean'||s.metric!=='page_views'||s.hostScope!=='exact'||hostViews===null||unknown===null||known+unknown!==hostViews)throw Error('Cloudflare scope or denominator does not reconcile');
 }
 const internal=s.internalViews??null;
 if(internal!==null&&(manual||s.internalVerified!==true||!integer(internal)||internal>hostViews))throw Error('Internal count is not attributable');
 return {host:s.host,days:s.days,recordedOn:s.recordedOn,source:s.source,countries:rows,
  knownCountryViews:known,reportedContinents,unknownViews:unknown,hostViews,internalViews:internal,externalEstimate:internal===null?null:hostViews-internal,
  sampled:manual?null:s.sampled,from:manual?null:s.from,through:manual?null:s.through,metric:'page_views'};
}
export function summarize(snapshot,observed=[],history=[]){
 const dates=new Map(observed.map(r=>[r.code,r.recordedOn]));
 const latest=observed.reduce((d,r)=>!d||r.recordedOn>d?r.recordedOn:d,null);
 return {snapshot:snapshot?{...snapshot,countries:[...snapshot.countries].sort((a,b)=>b.views-a.views||a.code.localeCompare(b.code))
 .map(r=>({...r,share:pct(r.views,snapshot.knownCountryViews),firstRecordedOn:dates.get(r.code)??snapshot.recordedOn}))}:null,
 cumulativeCountries:observed.length,latestRecordedOn:latest,
 newlyObserved:observed.filter(r=>r.recordedOn===latest),history,
 attribution:{countryToContent:null,countryToLanguage:null}};
}
