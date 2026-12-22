// Server-only D1 operations. Never return identity IDs or credential hashes.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HASH=/^[0-9a-f]{64}$/;
const reasons=new Set(["spam","harassment","privacy","unsafe","other"]);
function validate(hash,message){if(typeof hash!=="string"||!HASH.test(hash)||typeof message!=="string"||!UUID.test(message))throw new Error("invalid_input");}
export function createCommunityStore(db,fence={one:statement=>statement.run()}){
  return {
    async react(hash,message,active){
      validate(hash,message);if(typeof active!=="boolean")throw new Error("invalid_input");
      const now=Date.now();
      const valid="i.token_hash=? AND i.blocked=0 AND i.revoked_at IS NULL AND i.expires_at>?";
      const statement=active?
        db.prepare("INSERT INTO reactions(message_id,identity_id,created_at) SELECT m.id,i.id,? FROM messages m CROSS JOIN identities i WHERE m.id=? AND m.deleted_at IS NULL AND "+valid+" ON CONFLICT(message_id,identity_id) DO NOTHING").bind(now,message,hash,now):
        db.prepare("DELETE FROM reactions WHERE message_id=? AND identity_id IN (SELECT i.id FROM identities i WHERE "+valid+")").bind(message,hash,now);
      await fence.one(statement);
      return {ok:true};
    },
    async report(hash,message,reason){
      validate(hash,message);if(!reasons.has(reason))throw new Error("invalid_reason");
      const now=Date.now();
      const result=await fence.one(db.prepare("INSERT INTO reports(id,message_id,reporter_id,reason,created_at) SELECT ?,m.id,i.id,?,? FROM messages m CROSS JOIN identities i WHERE m.id=? AND m.deleted_at IS NULL AND i.token_hash=? AND i.blocked=0 AND i.revoked_at IS NULL AND i.expires_at>? AND (SELECT count(*) FROM reports r WHERE r.reporter_id=i.id AND r.created_at>?)<10 ON CONFLICT(message_id,reporter_id) DO NOTHING").bind(crypto.randomUUID(),reason,now,message,hash,now,now-3600000));
      return {accepted:result.meta.changes===1};
    }
  };
}
