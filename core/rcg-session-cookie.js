// Candidate helper; no route activation or cookie issuance at module load.
const name="__Host-rcg_session";
const valid=token=>typeof token==="string"&&/^[a-f0-9]{64}$/.test(token);
const attributes="; Path=/; Secure; HttpOnly; SameSite=Strict";
export function readSessionCookie(header){
 if(typeof header!=="string"||header.length>16384)return null;
 const values=header.split(";").map(s=>s.trim()).filter(s=>s.startsWith(name+"=")).map(s=>s.slice(name.length+1));
 return values.length===1&&valid(values[0])?values[0]:null;
}
export function issueSessionCookie(token,remainingSeconds){
 if(!valid(token)||!Number.isSafeInteger(remainingSeconds)||remainingSeconds<1||remainingSeconds>90*86400)throw Error("invalid_session");
 return name+"="+token+attributes+"; Max-Age="+remainingSeconds;
}
export function clearSessionCookie(){return name+"="+attributes+"; Max-Age=0";}
