// Server-only. Caller must verify moderator authorization independently.
// D1 batch executes transactionally. Never expose this store on public routes.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function id(v){if(typeof v!=="string"||!UUID.test(v))throw new Error("invalid_input");return v;}
function reason(v){if(typeof v!=="string"||!v.trim()||Array.from(v.trim()).length>500)throw new Error("invalid_reason");return v.trim();}
export function createModerationStore(db){
  return {
    async queue(){
      const r=await db.prepare("SELECT r.id,r.message_id,r.reason,r.created_at,m.body,m.deleted_at FROM reports r JOIN messages m ON m.id=r.message_id WHERE r.resolved_at IS NULL ORDER BY r.created_at,r.id LIMIT 30").all();
      return r.results;
    },
    async resolve(actor,report,action,note){
      id(actor);id(report);note=reason(note);
      if(!["dismiss","remove"].includes(action))throw new Error("invalid_action");
      const now=Date.now(),audit=crypto.randomUUID();
      const statements=[
        db.prepare("INSERT INTO moderation_audit(id,moderator_id,report_id,action,reason,created_at) SELECT ?,?,id,?,?,? FROM reports WHERE id=? AND resolved_at IS NULL").bind(audit,actor,action,note,now,report)
      ];
      if(action==="remove")statements.push(db.prepare("UPDATE messages SET body=NULL,deleted_at=? WHERE deleted_at IS NULL AND id IN (SELECT r.message_id FROM reports r JOIN moderation_audit a ON a.report_id=r.id WHERE a.id=?)").bind(now,audit));
      statements.push(db.prepare("UPDATE reports SET resolved_at=? WHERE id=? AND resolved_at IS NULL AND EXISTS(SELECT 1 FROM moderation_audit WHERE id=?)").bind(now,report,audit));
      const result=await db.batch(statements);
      if(result[0].meta.changes!==1)throw new Error("report_unavailable");
      return {ok:true};
    },
    async setBlocked(actor,identity,blocked,note){
      id(actor);id(identity);note=reason(note);
      if(typeof blocked!=="boolean")throw new Error("invalid_input");
      const now=Date.now(),audit=crypto.randomUUID(),value=blocked?1:0;
      // Audit target is stored as an internal UUID, not a nickname or credential.
      const result=await db.batch([
        db.prepare("INSERT INTO moderation_audit(id,moderator_id,action,reason,created_at) SELECT ?,?,?,?,? FROM identities WHERE id=? AND blocked<>?").bind(audit,actor,blocked?"block":"unblock",identity+" "+note.slice(0,460),now,identity,value),
        db.prepare("UPDATE identities SET blocked=? WHERE id=? AND EXISTS(SELECT 1 FROM moderation_audit WHERE id=?)").bind(value,identity,audit)
      ]);
      if(result[0].meta.changes!==1)throw new Error("identity_unavailable");
      return {ok:true};
    }
  };
}
