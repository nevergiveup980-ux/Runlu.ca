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
 async history(room,before){
  return await db.query<Awaited<ReturnType<ChatStore["history"]>>[number]>("select * from rcg_private.read_history($1::uuid,$2::timestamptz,$3::uuid)",[room,before?.time??null,before?.id??null]);
 },
 async publish(hash,room,body,reply){
  const rows=await db.query<{id:string}>("select rcg_private.publish_message($1::bytea,$2::uuid,$3::text,$4::uuid) as id",[hash,room,body,reply]);
  if(!rows[0]?.id)throw new Error("internal_error");
  return rows[0].id;
 },
 async remove(hash,message){
  const rows=await db.query<{deleted:boolean}>("select rcg_private.delete_message($1::bytea,$2::uuid) as deleted",[hash,message]);
  return rows[0]?.deleted===true;
 }
 };
}
// Pending: atomic issue_identity function, runtime connection, error normalization,
// dedicated role grants/RLS, and integration tests. Not deployable yet.
