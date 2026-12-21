import {createAccessAuthorizer} from "./global-footprint/access.mjs";
// Private Worker bundle only. Configuration is supplied at deployment, never by visitors.
export function createGardenAccess({issuer,audience,ownerEmail,moderatorId,fetcher=fetch,now=()=>Date.now()}){
 if(typeof moderatorId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(moderatorId))throw Error("invalid_moderator_id");
 const authorize=createAccessAuthorizer({issuer,audience,ownerEmail,fetcher,now});
 return Object.freeze({
  async verifyAccess(request){
   const allowed=await authorize(request);
   return {privatePulse:allowed,capacity:allowed,moderation:allowed};
  },
  async verifyModerator(request){
   return await authorize(request)?{id:moderatorId,role:"rcg_moderator"}:null;
  }
 });
}
