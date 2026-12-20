// Explicit mount in an authenticated private PULSE surface only.
// Rendering is not authorization. Caller must enforce server-side access.
import {capacityStatus} from "./rcg-capacity.js";
export function renderCapacityPanel(container,snapshot,options={}){
 const state=capacityStatus(snapshot,options);
 const root=document.createElement("section");
 root.setAttribute("aria-label","Chat Garden capacity");
 const add=(parent,tag,value)=>{const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;};
 add(root,"h2","RUNLU CHAT GARDEN · Capacity");
 if(state.status==="unavailable"){add(root,"p","Capacity data unavailable");container.replaceChildren(root);return;}
 add(root,"p",state.status==="stale"?"Stale measurement — refresh required":"Current measurement");
 add(root,"p","Measured: "+state.measuredAt);
 const mb=n=>(n/1000000).toFixed(2)+" MB";
 for(const [name,m] of [["Garden soft budget",state.garden],["Database quota",state.database]]){
  const section=document.createElement("section");root.append(section);add(section,"h3",name);
  if(!m){add(section,"p","Quota not verified");continue;}
  add(section,"p",mb(m.bytes)+" / "+mb(m.limit)+" · "+m.level);
  const meter=document.createElement("meter");meter.min=0;meter.max=100;meter.value=Math.min(100,m.percent);meter.setAttribute("aria-label",name+" usage");section.append(meter);
  add(section,"p",m.percent.toFixed(1)+"%");
  add(section,"p","Daily growth: "+(m.growthBytesPerDay===null?"Not enough history":mb(m.growthBytesPerDay)));
  add(section,"p","Estimated days remaining: "+(m.daysRemaining===null?"Unavailable":String(m.daysRemaining)));
 }
 for(const [label,value] of [["Stored message records",snapshot.messages_total],["New records in 24 hours",snapshot.messages_24h]])add(root,"p",label+": "+(Number.isSafeInteger(value)&&value>=0?String(value):"Unavailable"));
 add(root,"p","No automatic upgrades or message deletion.");
 container.replaceChildren(root);
}
