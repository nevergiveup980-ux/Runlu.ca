// Server-only candidate. Never expose the D1 binding or credential hashes.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HASH=/^[0-9a-f]{64}$/;
function id(v){if(typeof v!=="string"||!UUID.test(v))throw new Error("invalid_input");return v;}
function hash(v){if(typeof v!=="string"||!HASH.test(v))throw new Error("invalid_session");return v;}
export function createMessageStore(db,fence={one:statement=>statement.run()}){
  return {
    async history(room,before=null){
      id(room);
      if(before && (!Number.isSafeInteger(before.time)||before.time<0))throw new Error("invalid_cursor");
      if(before)id(before.id);
      const q=db.prepare(`SELECT m.id,CASE WHEN m.deleted_at IS NULL THEN i.nickname ELSE NULL END AS nickname,m.body,m.reply_to,m.created_at,m.deleted_at IS NOT NULL AS deleted FROM messages m JOIN identities i ON i.id=m.author_id WHERE m.room_id=? AND (? IS NULL OR m.created_at<? OR (m.created_at=? AND m.id<?)) ORDER BY m.created_at DESC,m.id DESC LIMIT 30`);
      const t=before?.time??null;
      const result=await q.bind(room,t,t,t,before?.id??null).all();
      return result.results.map(r=>({...r,created_at:new Date(r.created_at).toISOString(),deleted:!!r.deleted}));
    },
    async publish(tokenHash,room,body,reply=null){
      hash(tokenHash);id(room);if(reply!==null)id(reply);
      if(typeof body!=="string"||!body.trim()||Array.from(body.trim()).length>1000)throw new Error("invalid_body");
      const now=Date.now(),message=crypto.randomUUID();
      const r=await fence.one(db.prepare(`INSERT INTO messages(id,room_id,author_id,reply_to,body,created_at)
        SELECT ?,r.id,i.id,?,?,? FROM identities i JOIN rooms r ON r.id=? AND r.closed=0
        WHERE i.token_hash=? AND i.blocked=0 AND i.revoked_at IS NULL AND i.expires_at>?
        AND (SELECT count(*) FROM messages m WHERE m.author_id=i.id AND m.created_at>?)<5
        AND (? IS NULL OR EXISTS(SELECT 1 FROM messages p WHERE p.id=? AND p.room_id=r.id AND p.deleted_at IS NULL))`)
        .bind(message,reply,body.trim(),now,room,tokenHash,now,now-60000,reply,reply));
      if(r.meta.changes!==1)throw new Error("publish_denied");
      return message;
    },
    async remove(tokenHash,message){
      hash(tokenHash);id(message);const now=Date.now();
      const r=await fence.one(db.prepare(`UPDATE messages SET body=NULL,deleted_at=? WHERE id=? AND deleted_at IS NULL AND author_id IN (SELECT id FROM identities WHERE token_hash=? AND revoked_at IS NULL AND expires_at>?)`).bind(now,message,tokenHash,now));
      if(r.meta.changes!==1)throw new Error("delete_denied");
    }
  };
}
