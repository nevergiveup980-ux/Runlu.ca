// Independent close-only Cron candidate, for isolated scheduled-event tests only.
// No scheduled export in the deployed Worker, no routes, no API client, no management secret.
// A future separately-approved Worker may supply only its existing D1 binding and trusted scheduledTime.
import {COMMIT_MARGIN_MS,DB_TIME_MS,MAX_WINDOW_MS} from "./rcg-d1-write-window.mjs";
const latest="SELECT seq,grant_id,release_id,from_ms,until_ms,closed_ms FROM rcg_write_grants ORDER BY seq DESC LIMIT 1";
const close=`UPDATE rcg_write_grants SET closed_ms=${DB_TIME_MS}
 WHERE seq=? AND grant_id=? AND release_id=? AND from_ms=? AND until_ms=?
 AND seq=(SELECT MAX(seq) FROM rcg_write_grants) AND closed_ms IS NULL
 AND ? >= until_ms-${COMMIT_MARGIN_MS} AND ${DB_TIME_MS} >= until_ms-${COMMIT_MARGIN_MS}`;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
export async function closeTick(db,scheduledTime){
 if(!valid(scheduledTime))throw Error("invalid scheduled time");
 const g=await db.prepare(latest).first();
 if(!g||g.closed_ms!==null)return {closed:0};
 if(!valid(g.from_ms)||!valid(g.until_ms)||g.until_ms-g.from_ms<=COMMIT_MARGIN_MS||g.until_ms-g.from_ms>MAX_WINDOW_MS)throw Error("invalid stored grant");
 if(scheduledTime<g.until_ms-COMMIT_MARGIN_MS)return {closed:0};
 const result=await db.prepare(close).bind(g.seq,g.grant_id,g.release_id,g.from_ms,g.until_ms,scheduledTime).run();
 if(result?.success!==true||![0,1].includes(result?.meta?.changes))throw Error("closure not confirmed");
 return {closed:result.meta.changes};
}
export async function scheduledCandidate(controller,env){
 return closeTick(env.RCG_DB,controller.scheduledTime);
}
