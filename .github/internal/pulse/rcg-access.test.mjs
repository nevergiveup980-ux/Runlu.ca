import {test} from "node:test";
import assert from "node:assert/strict";
import {createGardenAccess} from "./rcg-access.mjs";
test("garden access requires a valid signed owner app assertion",async()=>{
 const issuer="https://example.cloudflareaccess.com",audience="test-audience",ownerEmail="owner@example.com",moderatorId="22222222-2222-4222-8222-222222222222",now=()=>1760000000000;
 const keys=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
 const jwk=await crypto.subtle.exportKey("jwk",keys.publicKey);jwk.kid="test-key";jwk.alg="RS256";
 const access=createGardenAccess({issuer,audience,ownerEmail,moderatorId,now,fetcher:async()=>Response.json({keys:[jwk]})});
 const enc=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
 const claims={iss:issuer,aud:[audience],type:"app",email:ownerEmail,iat:now()/1000-10,exp:now()/1000+60};
 async function token(overrides={}){const payload=enc({alg:"RS256",kid:"test-key"})+"."+enc({...claims,...overrides});const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",keys.privateKey,new TextEncoder().encode(payload));return payload+"."+Buffer.from(sig).toString("base64url");}
 const req=headers=>new Request("https://pulse.example.com",{headers});
 const valid=await token();
 assert.deepEqual(await access.verifyAccess(req({"cf-access-jwt-assertion":valid})),{privatePulse:true,capacity:true,moderation:true});
 assert.deepEqual(await access.verifyModerator(req({cookie:"CF_Authorization="+valid})),{id:moderatorId,role:"rcg_moderator"});
 for(const headers of [{},{"x-owner-email":ownerEmail},{"cf-access-jwt-assertion":await token({email:"other@example.com"})},{"cf-access-jwt-assertion":await token({aud:["wrong"]})},{"cf-access-jwt-assertion":await token({exp:now()/1000-1})},{"cf-access-jwt-assertion":valid.split(".").slice(0,2).join(".")+".AAAA"},{cookie:"CF_Authorization="+valid+"; CF_Authorization="+valid}]){
  assert.deepEqual(await access.verifyAccess(req(headers)),{privatePulse:false,capacity:false,moderation:false});
  assert.equal(await access.verifyModerator(req(headers)),null);
 }
});
