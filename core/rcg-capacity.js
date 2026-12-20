// Private PULSE candidate. No network, storage, billing or deletion side effects.
export function capacityStatus(snapshot,{gardenBudget=100000000,databaseBudget=null,previous=null,now=Date.now(),maxAgeMs=86400000}={}){
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 const budget=n=>valid(n)&&n>0;
 const t=Date.parse(snapshot?.measured_at);
 if(!snapshot||!valid(snapshot.garden_bytes)||!valid(snapshot.database_bytes)||snapshot.garden_bytes>snapshot.database_bytes||!Number.isFinite(t)||t>now||!budget(gardenBudget)|| (databaseBudget!==null&&!budget(databaseBudget)))return {status:"unavailable"};
 const metric=(bytes,limit,old)=>{
  const percent=bytes/limit*100;
  const level=percent>=90?"critical":percent>=80?"prepare":percent>=70?"warning":percent>=50?"watch":"normal";
  const elapsed=(t-Date.parse(previous?.measured_at))/86400000;
  const growth=valid(old)&&elapsed>=1?(bytes-old)/elapsed:null;
  return {bytes,limit,percent,level,growthBytesPerDay:growth,daysRemaining:bytes>=limit?0:growth>0?Math.ceil((limit-bytes)/growth):null};
 };
 return {status:now-t>maxAgeMs?"stale":"current",measuredAt:snapshot.measured_at,garden:metric(snapshot.garden_bytes,gardenBudget,previous?.garden_bytes),database:databaseBudget===null?null:metric(snapshot.database_bytes,databaseBudget,previous?.database_bytes)};
}
