import {CAPTURE_WINDOWS,validDate} from './data.mjs';
const ENDPOINT='https://api.cloudflare.com/client/v4/graphql';
const CALGARY='America/Edmonton', HOUR=3600000, DAY=24*HOUR;
const metric='rumPageloadEventsAdaptiveGroups';
const settingsQuery=`query FootprintSettings($account: String!) {
 viewer { accounts(filter:{accountTag:$account}) { settings { ${metric} { enabled maxPageSize maxDuration notOlderThan } } } }
}`;
const query=`query Footprint($account: String!,$start: Time!,$end: Time!,$host: String!,$limit: Int!) {
 viewer { accounts(filter:{accountTag:$account}) {
 totals: ${metric}(limit:1,filter:{datetime_geq:$start,datetime_lt:$end,requestHost:$host,bot:0}) { count avg { sampleInterval } }
 countries: ${metric}(limit:$limit,orderBy:[count_DESC],filter:{datetime_geq:$start,datetime_lt:$end,requestHost:$host,bot:0}) { count avg { sampleInterval } dimensions { countryName } }
 } }
}`;
const clockFmt=new Intl.DateTimeFormat('en-CA',{timeZone:CALGARY,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const parts=(ms)=>Object.fromEntries(clockFmt.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
export function calgaryMidnight(date){
 if(!validDate(date))throw Error('Invalid Calgary date');
 const target=Date.parse(date);let ms=target;
 for(let i=0;i<3;i++){
   const {year,month,day,hour,minute,second}=parts(ms);
   const offset=Date.UTC(+year,+month-1,+day,+hour,+minute,+second)-target;
   if(!offset)return new Date(ms);
   ms-=offset;
 }
 throw Error('Calgary midnight unresolved');
}
const gregorian=(stamp,days)=>new Date(Date.parse(stamp)+DAY*days).toISOString().slice(0,10);
const goodCount=n=>Number.isSafeInteger(n)&&n>=0;
const sampling=n=>typeof n==='number'&&Number.isFinite(n)&&n>=1;
const unknown=new Set(['','unknown','xx','zz','n/a','not available']);
function countryResolver(){
 const names=new Map(), iso=new Set();
 const display=new Intl.DisplayNames(['en'],{type:'region',fallback:'none'});
 const key=s=>s.trim().toLowerCase().normalize('NFKC').replace(/[’‘]/g,"'");
 for(let a=65;a<=90;a++)for(let b=65;b<=90;b++){
   const code=String.fromCharCode(a,b),label=display.of(code);
   if(!label||['EU','EZ','UN','QO','ZZ','XA','XB','XK'].includes(code))continue;
   iso.add(code);names.set(key(label),code);
 }
 for(const [a,b] of [['United States of America','US'],['Korea, Republic of','KR'],['Viet Nam','VN'],['Russian Federation','RU'],['Iran, Islamic Republic of','IR'],['Taiwan, Province of China','TW'],['Czech Republic','CZ'],['Türkiye','TR']])names.set(key(a),b);
 return label=>{
   if(typeof label!=='string'&&label!==null)return false;
   const str=label??'', upper=str.trim().toUpperCase();
   if(unknown.has(key(str)))return null;
   return iso.has(upper)?upper:names.get(key(str))??false;
 };
}
export function createCloudflareReader({account,token,expectedHost,fetcher=fetch,now=()=>new Date(),settleHours=12}){
 if(typeof account!=='string'||!account||typeof token!=='string'||!token||!expectedHost||!Number.isFinite(settleHours)||settleHours<0)throw Error('Invalid provider configuration');
 const resolve=countryResolver();
 async function readGraphQL(document,params={}){
   const response=await fetcher(ENDPOINT,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:document,variables:{account,...params}})});
   if(!response.ok)return null;
   const payload=await response.json();
   const accounts=payload?.data?.viewer?.accounts;
   return !payload?.errors?.length&&Array.isArray(accounts)&&accounts.length===1?accounts[0]:null;
 }
 let settingsP;
 return async ({host,days,from,through,recordedOn,timeZone})=>{
   if(host!==expectedHost||timeZone!==CALGARY||!CAPTURE_WINDOWS.includes(days)||![from,through,recordedOn].every(validDate)
     ||gregorian(from,days-1)!==through||gregorian(through,1)!==recordedOn)return null;
   try{
     const start=calgaryMidnight(from),end=calgaryMidnight(recordedOn), current=now();
     if(!Number.isFinite(+current)||current-end<settleHours*HOUR)return null;
     settingsP??=readGraphQL(settingsQuery);
     const cap=(await settingsP)?.settings?.[metric];
     if(!cap?.enabled||!Number.isSafeInteger(cap.maxPageSize)||cap.maxPageSize<2
       ||!Number.isSafeInteger(cap.maxDuration)||!Number.isSafeInteger(cap.notOlderThan)
       ||!(cap.maxDuration>0&&cap.notOlderThan>0)||(end-start)/1000>cap.maxDuration||(current-start)/1000>cap.notOlderThan)return null;
     const limit=Math.min(cap.maxPageSize,256);
     const r=await readGraphQL(query,{host,start:start.toISOString(),end:end.toISOString(),limit});
     if(!Array.isArray(r?.totals)||r.totals.length!==1||!Array.isArray(r.countries)||r.countries.length>=limit)return null;
     const metricRow=r.totals[0];
     if(!goodCount(metricRow?.count)||!sampling(metricRow?.avg?.sampleInterval))return null;
     let sampled=metricRow.avg.sampleInterval>1, unknownViews=0;
     const countries=new Map(), labels=new Set();
     for(const row of r.countries){
       const label=row?.dimensions?.countryName, code=resolve(label);
       if(code===false||labels.has(label)||!goodCount(row?.count)||!sampling(row?.avg?.sampleInterval))return null;
       labels.add(label); sampled ||= row.avg.sampleInterval>1;
       if(code===null)unknownViews+=row.count;
       else {
         if(countries.has(code))return null;
         countries.set(code,row.count);
       }
     }
     const hostViews=metricRow.count, known=Array.from(countries.values()).reduce((n,x)=>n+x,0);
     if(!goodCount(known)||!goodCount(unknownViews)||known+unknownViews!==hostViews)return null;
     return {host,days,from,through,recordedOn,source:'cloudflare',metric:'page_views',hostScope:'exact',complete:true,
       sampled,hostViews,unknownViews,countries:Array.from(countries,([code,views])=>({code,views}))};
   }catch{return null;}
 };
}
