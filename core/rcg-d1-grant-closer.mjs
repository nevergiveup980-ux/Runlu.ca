// Independent close-only scheduled handler. No HTTP route, API client or management credential.
// The isolated candidate has no configured Cron; actual deployment requires separate authorization.
import {COMMIT_MARGIN_MS,DB_TIME_MS,MAX_WINDOW_MS,RELEASE_ID} from "./rcg-d1-write-window.mjs";
const latest="SELECT seq,grant_id,release_id,from_ms,until_ms,closed_ms FROM rcg_write_grants ORDER BY seq DESC LIMIT 1";
const close=`UPDATE rcg_write_grants SET closed_ms=${DB_TIME_MS}
 WHERE seq=? AND grant_id=? AND release_id=? AND from_ms=? AND until_ms=?
 AND seq=(SELECT MAX(seq) FROM rcg_write_grants) AND closed_ms IS NULL
 AND ? >= until_ms-${COMMIT_MARGIN_MS} AND ${DB_TIME_MS} >= until_ms-${COMMIT_MARGIN_MS}`;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
export async function closeTick(db,scheduledTime){
 if(!valid(scheduledTime))throw Error("invalid scheduled time");
 if(!db||typeof db.prepare!=="function")throw Error("missing D1 binding");
 const g=await db.prepare(latest).first();
 if(!g||g.closed_ms!==null)return {closed:0};
 // A delayed invocation of a superseded build cannot close a grant for a newer release.
 if(g.release_id!==RELEASE_ID)return {closed:0};
 if(!valid(g.seq)||g.seq<1||typeof g.grant_id!=="string"||!/^[0-9a-f]{32}$/.test(g.grant_id))throw Error("invalid stored grant");
 if(!valid(g.from_ms)||!valid(g.until_ms)||g.until_ms-g.from_ms<=COMMIT_MARGIN_MS||g.until_ms-g.from_ms>MAX_WINDOW_MS)throw Error("invalid stored grant");
 if(scheduledTime<g.until_ms-COMMIT_MARGIN_MS)return {closed:0};
 const result=await db.prepare(close).bind(g.seq,g.grant_id,g.release_id,g.from_ms,g.until_ms,scheduledTime).run();
 if(result?.success!==true||![0,1].includes(result?.meta?.changes))throw Error("closure not confirmed");
 return {closed:result.meta.changes};
}
export async function scheduledCandidate(controller,env){
 return closeTick(env?.RCG_DB,controller?.scheduledTime);
}
