// Pure offline intake validator. It does not write or promote the registry.
export const OPERATIONS=['new_work','new_edition','add_platform_listing','add_url_alias'];
export const STATES=['draft','manuscript_complete','submitted','review_passed','storefront_claimed'];
export const LANGUAGES=['en','zh-Hans','zh-Hant','zh','fr','es','other'];
const FIELDS=['schema_version','operation','work_id','titles','edition_ref','edition_language','state','storefront_url','evidence_kind','evidence_reference'];
const TITLE_LANGS=['en','zh','fr','es','zh-tw'];
const EVIDENCE=['owner_record','publisher_record','public_storefront','repository_record'];
const SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const clean=(x,max)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=max&&!/[\u0000-\u001f\u007f]/.test(x);
export function canonicalListing(url){
 if(!clean(url,1000))throw Error('bad url');
 const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)throw Error('bad origin');
 let m,platform,id;
 if(u.hostname==='books.apple.com'&&(m=u.pathname.match(/^\/[a-z]{2}\/book\/(?:[^/]+\/)?id(\d+)\/?$/i))){platform='apple';id=m[1]}
 else if((u.hostname==='books.google.com'&&(/^\/books(?:\/about\/[^/]+)?\/?$/.test(u.pathname)))||(u.hostname==='play.google.com'&&/^\/store\/books\/details(?:\/[^/]+)?\/?$/.test(u.pathname))){
  const ids=u.searchParams.getAll('id');if(ids.length!==1||!/^[A-Za-z0-9_-]+$/.test(ids[0]))throw Error('bad google id');platform='google';id=ids[0]
 }else if(u.hostname==='readmoo.com'&&(m=u.pathname.match(/^\/book\/(\d+)\/?$/))){platform='readmoo';id=m[1]}
 else throw Error('unknown storefront path');
 return {id:platform+':'+id,url:u.href};
}
const normalized=x=>x.normalize('NFKC').toLocaleLowerCase('en').replace(/[\p{P}\p{Z}\p{S}\s]/gu,'');
export function makeIndex(census,sourceBlob){
 return {source_blob:sourceBlob,works:census.works.map(w=>({id:w.id,titles:w.titles,offers:w.offers.map(o=>({id:o.platform_id,language:o.edition_language,urls:o.urls}))}))};
}
export function review(index,proposal){
 const errors=[],warnings=[];const err=(code,field)=>errors.push({code,field});const warn=(code,field)=>warnings.push({code,field});
 if(!isObj(proposal)){err('INVALID_OBJECT','proposal');return finish()}
 for(const k of Object.keys(proposal))if(!FIELDS.includes(k))err('UNKNOWN_FIELD',k);
 if(proposal.schema_version!==1)err('INVALID_SCHEMA','schema_version');
 const op=proposal.operation;if(!OPERATIONS.includes(op))err('INVALID_OPERATION','operation');
 const id=proposal.work_id;
 if(!clean(id,100)||!SLUG.test(id))err('INVALID_WORK_ID','work_id');
 const known=index.works.find(w=>w.id===id);
 if(op==='new_work'&&known)err('DUPLICATE_WORK_ID','work_id');
 if(op!=='new_work'&&!known)err('WORK_NOT_FOUND','work_id');
 if(op==='new_work'){
  const t=proposal.titles;if(!isObj(t))err('TITLES_REQUIRED','titles');
  else{
   for(const key of Object.keys(t))if(!TITLE_LANGS.includes(key))err('UNKNOWN_TITLE_LANGUAGE','titles.'+key);
   for(const lang of TITLE_LANGS){if(lang==='zh-tw'&&!Object.hasOwn(t,lang))continue;if(!clean(t[lang],300)||!normalized(t[lang]))err('TITLE_REQUIRED','titles.'+lang)}
   const requested=Object.values(t).filter(x=>typeof x==='string').map(normalized).filter(Boolean);
   if(index.works.some(w=>Object.values(w.titles).some(x=>requested.includes(normalized(x)))))err('DUPLICATE_TITLE_REVIEW','titles');
  }
 }else if(proposal.titles!==undefined)err('EXISTING_TITLE_IMMUTABLE','titles');
 if(!clean(proposal.edition_ref,100)||!SLUG.test(proposal.edition_ref))err('EDITION_REF_REQUIRED','edition_ref');
 if(!LANGUAGES.includes(proposal.edition_language))err('EDITION_LANGUAGE_REQUIRED','edition_language');
 if(!STATES.includes(proposal.state))err('INVALID_STATE','state');
 if(!EVIDENCE.includes(proposal.evidence_kind))err('EVIDENCE_KIND_REQUIRED','evidence_kind');
 if(!clean(proposal.evidence_reference,500))err('EVIDENCE_REFERENCE_REQUIRED','evidence_reference');
 const supplied=proposal.storefront_url!==undefined&&proposal.storefront_url!=='';
 let candidate=null;
 if(supplied){try{candidate=canonicalListing(proposal.storefront_url)}catch{err('INVALID_STOREFRONT','storefront_url')}}
 if(proposal.state==='storefront_claimed'&&!supplied)err('STOREFRONT_REQUIRED','storefront_url');
 if(supplied&&proposal.state!=='storefront_claimed')err('STATE_URL_CONFLICT','state');
 if(['add_platform_listing','add_url_alias'].includes(op)&&(!supplied||proposal.state!=='storefront_claimed'))err('OFFER_REQUIRES_STOREFRONT','state');
 if(candidate){
  const all=index.works.flatMap(w=>w.offers.map(o=>({work:w.id,...o})));
  const owned=all.find(o=>o.id===candidate.id);
  const repeated=all.some(o=>o.urls.some(u=>{try{return canonicalListing(u).url===candidate.url}catch{return u===proposal.storefront_url}}));
  if(repeated)err('DUPLICATE_URL','storefront_url');
  if(owned&&owned.work!==id)err('LISTING_OWNED_BY_OTHER_WORK','storefront_url');
  if(op==='add_url_alias'){
   if(!owned||owned.work!==id)err('ALIAS_REQUIRES_EXISTING_LISTING','storefront_url');
   else if(owned.language&&owned.language!==proposal.edition_language)err('ALIAS_LANGUAGE_MISMATCH','edition_language');
  }else if(owned)err('LISTING_ALREADY_REGISTERED_USE_ALIAS','storefront_url');
 }
 if(op==='new_edition'||op==='add_platform_listing'||op==='add_url_alias'){
  warn('EDITION_ID_NOT_YET_AUTHORITATIVE','edition_ref');
  if(known?.offers.some(o=>o.language===proposal.edition_language))warn('EXISTING_LANGUAGE_RECORD_REVIEW','edition_language');
 }
 if(proposal.state==='review_passed')warn('REVIEW_IS_NOT_PUBLICATION','state');
 if(proposal.state==='storefront_claimed')warn('LIVE_AVAILABILITY_UNVERIFIED','state');
 warn('EVIDENCE_NOT_INDEPENDENTLY_VERIFIED','evidence_reference');
 return finish();
 function finish(){return {schema_version:1,registry_source_blob:index.source_blob,structural_check:errors.length?'blocked':'ready_for_human_review',errors,warnings,publication_allowed:false,registry_write_allowed:false,owner_approval_required:true,proposal:isObj(proposal)?proposal:null}}
}
