(()=>{"use strict";
// Explicit mount only. Polling fallback, not a realtime subscription.
function start(refresh,{interval=15000,maxInterval=120000,doc=document,win=window}={}){
 if(typeof refresh!=="function"||!Number.isFinite(interval)||interval<1000||!Number.isFinite(maxInterval)||maxInterval<interval)throw Error("invalid_refresh_config");
 let timer=null,disposed=false,running=false,delay=interval;
 const active=()=>!disposed&&doc.visibilityState==="visible"&&win.navigator.onLine!==false;
 function clear(){if(timer!==null){win.clearTimeout(timer);timer=null;}}
 function schedule(){clear();if(active()&&!running)timer=win.setTimeout(tick,delay);}
 async function tick(){clear();if(!active()||running)return;running=true;
  try{const result=await refresh();delay=result===false?Math.min(maxInterval,delay*2):interval;}
  catch{delay=Math.min(maxInterval,delay*2);}
  finally{running=false;schedule();}
 }
 function changed(){clear();if(active()){delay=interval;void tick();}}
 doc.addEventListener("visibilitychange",changed);win.addEventListener("online",changed);win.addEventListener("offline",changed);
 schedule();
 return Object.freeze({dispose(){disposed=true;clear();doc.removeEventListener("visibilitychange",changed);win.removeEventListener("online",changed);win.removeEventListener("offline",changed);}});
}
window.RunluChatRefresh=Object.freeze({start});
})();
