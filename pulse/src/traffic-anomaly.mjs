// TI-001 E04: pure anomaly assessment; no polling, network or deployment.
// Each row represents an independently obtained, same-local-clock window.
// windowKey must include local start/end clock, timezone and metric definition.
const countOK=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const median=xs=>{const a=[...xs].sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:a[i-1]/2+a[i]/2;};
const dayNumber=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?+d/86400000:NaN;};
export function assessAnomaly(current, history, {lookback=7,minDays=5,minExcess=20}={}) {
  const unavailable=reason=>({status:'unavailable',reason,baseline:null,ratio:null});
  const good=r=>r&&countOK(r.count)&&r.complete===true&&typeof r.host==='string'&&r.host.length>0&&typeof r.windowKey==='string'&&r.windowKey.length>0&&Number.isFinite(dayNumber(r.day))&&['RUM_PAGE_VIEWS','HTTP_REQUESTS'].includes(r.metric)&&['exact','estimated'].includes(r.quality);
  if(!good(current)||!Array.isArray(history)||![7,30].includes(lookback)||!Number.isInteger(minDays)||minDays<5||minDays>lookback||!countOK(minExcess))return unavailable('INVALID_OR_INCOMPLETE_INPUT');
  const days=new Map(),today=dayNumber(current.day);
  for(const r of history){
    if(!good(r)||r.host!==current.host||r.metric!==current.metric||r.windowKey!==current.windowKey)continue;
    const age=today-dayNumber(r.day);
    if(age<1||age>lookback)continue;
    if(days.has(r.day))return unavailable('DUPLICATE_BASELINE_DAY');
    days.set(r.day,r);
  }
  if(days.size<minDays)return unavailable('INSUFFICIENT_COMPARABLE_HISTORY');
  const rows=[...days.values()],base=median(rows.map(r=>r.count)),excess=current.count-base,ratio=base>0?current.count/base:null;
  const quality=current.quality==='estimated'||rows.some(r=>r.quality==='estimated')?'estimated':'exact';
  const status=excess>=minExcess?(base===0?'review':ratio>=10?'high':ratio>=3?'review':'normal'):'normal';
  return {status,baseline:base,ratio,excess,historyDays:rows.length,quality,metric:current.metric,lookback,
    reason:base===0?'ZERO_BASELINE':status==='normal'?'BELOW_THRESHOLD':'VOLUME_ANOMALY_NOT_ATTACK_PROOF'};
}
export function assessConcentration(total, largest, {sameScope=false}={}) {
  if(!sameScope||!countOK(total)||!countOK(largest)||total===0||largest>total)return {status:'unavailable',share:null};
  const share=largest/total;
  return {status:share>=0.2?'review':'normal',share,reason:'SOURCE_CONCENTRATION_NOT_IDENTITY'};
}
