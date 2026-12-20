import type {ChatStore} from "./handler.ts";
// Inject a dedicated, least-privilege PostgreSQL connection in the runtime.
// No credentials, public Data API exposure or production connection here.
export interface QueryExecutor {
 query<T>(sql:string,params:unknown[]):Promise<T[]>;
}
export function createStore(db:QueryExecutor):ChatStore {
 return {
 async issue(hash,name,abuseKey){
  await db.query("select rcg_private.issue_identity($1::bytea,$2::text,$3::text)",[hash,name,abuseKey]);
 },
 async messageState(hash,ids){
  return await db.query<{message_id:string;owned:boolean;reacted:boolean}>("select * from rcg_private.message_state($1::bytea,$2::uuid[])",[hash,ids]);
 },
 async status(hash){
  const rows=await db.query<{nickname:string|null}>("select rcg_private.session_status($1::bytea) as nickname",[hash]);
  return rows[0]?.nickname??null;
 },
 async revoke(hash){
  const rows=await db.query<{revoked:boolean}>("select rcg_private.revoke_session($1::bytea) as revoked",[hash]);
  return rows[0]?.revoked===true;
 },
 async history(room,before){
  return await db.query<Awaited<ReturnType<ChatStore["history"]>>[number]>("select * from rcg_private.read_history($1::uuid,$2::timestamptz,$3::uuid)",[room,before?.time??null,before?.id??null]);
 },
 async publish(hash,room,body,reply){
  const rows=await db.query<{id:string}>("select rcg_private.publish_message($1::bytea,$2::uuid,$3::text,$4::uuid) as id",[hash,room,body,reply]);
  if(!rows[0]?.id)throw new Error("internal_error");
  return rows[0].id;
 },
 async react(hash,message,active){
  const rows=await db.query<{active:boolean}>("select rcg_private.set_reaction($1::bytea,$2::uuid,$3::boolean) as active",[hash,message,active]);
  return rows[0]?.active===true;
 },
 async report(hash,message,reason){
  const rows=await db.query<{reported:boolean}>("select rcg_private.report_message($1::bytea,$2::uuid,$3::text) as reported",[hash,message,reason]);
  return rows[0]?.reported===true;
 },
 async remove(hash,message){
  const rows=await db.query<{deleted:boolean}>("select rcg_private.delete_message($1::bytea,$2::uuid) as deleted",[hash,message]);
  return rows[0]?.deleted===true;
 }
 };
}
// Pending: atomic issue_identity function, runtime connection, error normalization,
// dedicated role grants/RLS, and integration tests. Not deployable yet.
