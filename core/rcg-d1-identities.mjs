// Server only. D1 batch is transactional; schema CHECK constraint required before issuance.
const HEX=/^[0-9a-f]{64}$/;
const DAY=86400000;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
export async function credentialHash(token){
  if(typeof token!=="string"||!HEX.test(token))throw new Error("invalid_session");
  return hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)));
}
export function createIdentityStore(db,fence={many:statements=>db.batch(statements),one:statement=>statement.run()}){
  return {
    async issue(name,abuseKey){
      if(typeof name!=="string"||!name.trim()||Array.from(name.trim()).length>40||typeof abuseKey!=="string"||!HEX.test(abuseKey))throw new Error("invalid_input");
      const token=hex(crypto.getRandomValues(new Uint8Array(32)));
      const hash=await credentialHash(token), now=Date.now(), bucket=Math.floor(now/3600000)*3600000;
      // The CHECK issued<=3 aborts the entire batch on the fourth issuance.
      await fence.many([
        db.prepare("INSERT INTO issuance_quota(abuse_key,bucket,issued) VALUES(?,?,1) ON CONFLICT(abuse_key,bucket) DO UPDATE SET issued=issued+1").bind(abuseKey,bucket),
        db.prepare("INSERT INTO identities(id,token_hash,nickname,created_at,expires_at) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),hash,name.trim(),now,now+90*DAY)
      ]);
      return {token,nickname:name.trim()};
    },
    async status(hash){
      if(typeof hash!=="string"||!HEX.test(hash))throw new Error("invalid_session");
      const row=await db.prepare("SELECT nickname,blocked FROM identities WHERE token_hash=? AND revoked_at IS NULL AND expires_at>?").bind(hash,Date.now()).first();
      return row?{valid:true,nickname:row.nickname,blocked:!!row.blocked}:{valid:false};
    },
    async revoke(hash){
      if(typeof hash!=="string"||!HEX.test(hash))throw new Error("invalid_session");
      await fence.one(db.prepare("UPDATE identities SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL").bind(Date.now(),hash));
      return {revoked:true};
    }
  };
}
