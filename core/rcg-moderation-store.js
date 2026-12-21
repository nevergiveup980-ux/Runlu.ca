// Server-only. Supply a dedicated rcg_moderator connection, not a public client.
export function createModerationStore(db){
 if(typeof db?.query!=="function")throw Error("invalid_database");
 return Object.freeze({
  async queue(cursor=null){
   return db.query("select report_id,message_id,reason,reported_at,body,deleted from rcg_private.read_report_queue($1::timestamptz,$2::uuid)",[cursor?.time??null,cursor?.id??null]);
  },
  async resolve(actor,report,decision,reason){
   if(!["dismiss","remove"].includes(decision))throw Error("invalid_decision");
   const rows=await db.query("select rcg_private.resolve_report($1::uuid,$2::uuid,$3::text,$4::text) as changed",[actor,report,decision,reason]);
   return rows[0]?.changed===true;
  },
  async block(actor,message,blocked,reason){
   if(typeof blocked!=="boolean")throw Error("invalid_block");
   const rows=await db.query("select rcg_private.set_identity_block($1::uuid,$2::uuid,$3::boolean,$4::text) as changed",[actor,message,blocked,reason]);
   return rows[0]?.changed===true;
  }
 });
}
