// Offline projection; no network, clock, storage, mutation, or production binding.
export const SOURCE_BLOB='f87c5410fbda96512da7ee3ded2eb97c46adfb80';
export const SOURCE_REVISION='b426a36865d207556f31bfcf2f299d3d53d3f5af';
const states=['site_claim_with_storefront','site_claim_without_storefront','storefront_link_only','conflicting_publication_evidence','completed_publication_unconfirmed','explicitly_unpublished'];
const platforms=['apple','google','readmoo'];
const languages=['en','zh','fr','es','zh-tw'];
const enc=new TextEncoder();
const check=(cond,msg)=>{if(!cond)throw Error(msg)};
const hex=buf=>Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('');
export async function gitBlob(bytes){
 const prefix=enc.encode('blob '+bytes.length+'\0'),all=new Uint8Array(prefix.length+bytes.length);all.set(prefix);all.set(bytes,prefix.length);
 return hex(await crypto.subtle.digest('SHA-1',all));
}
function listingId(url){
 const u=new URL(url);check(u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443'),'Invalid URL');
 let id=null;
 if(u.hostname==='books.apple.com')id=u.pathname.match(/\/id(\d+)\/?$/)?.[1]&&'apple:'+u.pathname.match(/\/id(\d+)\/?$/)[1];
 else if(u.hostname==='books.google.com'||(u.hostname==='play.google.com'&&(u.pathname==='/store/books/details'||u.pathname.startsWith('/store/books/details/')))){
  const a=u.searchParams.getAll('id');if(a.length===1&&/^[A-Za-z0-9_-]+$/.test(a[0]))id='google:'+a[0];
 }else if(u.hostname==='readmoo.com'){const a=u.pathname.match(/^\/book\/(\d+)\/?$/);if(a)id='readmoo:'+a[1]}
 check(id,'Unknown storefront');return id;
}
function titles(w){const t={};for(const l of languages){if(l==='zh-tw'&&!w.titles[l])continue;const x=w.titles[l];check(typeof x==='string'&&x.trim().length>0&&x.length<=300,'Missing title');t[l]=x}return t}
export async function project(bytes,{expectedBlob=SOURCE_BLOB,sourceRevision=SOURCE_REVISION}={}){
 check(bytes instanceof Uint8Array,'Expected bytes');check(/^[a-f0-9]{40}$/.test(expectedBlob)&&/^[a-f0-9]{40}$/.test(sourceRevision),'Invalid source identity');
 const blob=await gitBlob(bytes);check(blob===expectedBlob,'Registry SHA mismatch');
 const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));check(raw.schema_version===2&&raw.mode==='offline_candidate','Not reviewed candidate schema');
 check(/^[a-f0-9]{40}$/.test(raw.source_commit),'Invalid census source revision');
 const sources=new Map();const allUrls=new Set();
 for(const s of raw.sources){check(typeof s.path==='string'&&!s.path.startsWith('/')&&!s.path.split('/').includes('..')&&!sources.has(s.path)&&/^[a-f0-9]{40}$/.test(s.sha),'Invalid source entry');sources.set(s.path,new Set(s.storefront_urls));for(const u of s.storefront_urls){listingId(u);allUrls.add(u)}}
 const count=Object.fromEntries(states.map(k=>[k,0])),pc=Object.fromEntries(platforms.map(k=>[k,0])),lc={en:0,zh:0,'zh-Hans':0,'zh-Hant':0,unconfirmed:0},works=[],ids=new Set(),offers=new Set(),seenUrls=new Set(),series=[];
 for(const w of raw.works){
  check(typeof w.id==='string'&&/^[a-z0-9-]+$/.test(w.id)&&!ids.has(w.id),'Invalid or duplicate work');ids.add(w.id);
  check(states.includes(w.state)&&w.live_verified===false&&typeof w.homepage_card==='boolean','Unsupported work state');
  check(Array.isArray(w.offers)&&Boolean(w.offers.length)===['site_claim_with_storefront','storefront_link_only'].includes(w.state),'State vs offers mismatch');count[w.state]++;
  const scope=new Set(w.source_paths.flatMap(p=>{check(sources.has(p),'Unknown work source');return [...sources.get(p)]}));
  for(const o of w.offers){
   check(!offers.has(o.platform_id)&&o.availability==='not_live_verified'&&Array.isArray(o.urls)&&o.urls.length>0,'Invalid listing');
   offers.add(o.platform_id);const plat=o.platform_id.split(':')[0];check(platforms.includes(plat),'Unknown platform');pc[plat]++;
   const lang=o.edition_language??'unconfirmed';check(Object.hasOwn(lc,lang),'Unknown edition language');lc[lang]++;
   for(const u of o.urls){check(listingId(u)===o.platform_id&&scope.has(u)&&!seenUrls.has(u),'Unbacked or duplicate URL');seenUrls.add(u)}
   const actual=[...sources].filter(([,urls])=>o.urls.some(u=>urls.has(u))).map(([p])=>p).sort();
   check(JSON.stringify([...o.source_paths].sort())===JSON.stringify(actual),'Listing source mismatch');
  }
  const vols=w.volumes??[];check(Array.isArray(vols)&&vols.every((v,i)=>v.number===i+1&&['unconfirmed','site_claim_without_storefront','review_passed_availability_unconfirmed'].includes(v.store_state)),'Unsupported volume state');
  if(vols.length)series.push({id:w.id,volumes:vols.length,storefront_states:vols.reduce((a,v)=>(a[v.store_state]=(a[v.store_state]??0)+1,a),{})});
  works.push({id:w.id,titles:titles(w),state:w.state,featured:w.homepage_card,listing_count:w.offers.length,volume_count:vols.length});
 }
 check(allUrls.size===seenUrls.size&&[...allUrls].every(x=>seenUrls.has(x)),'Incomplete storefront inventory');
 const groupIds=new Set(raw.series_relationships.map(s=>s.series==='THE NINTH TRACE'?'the-ninth-trace':s.series));
 const issues=[];const issueIds=new Set();
 for(const i of raw.open_issues){check((ids.has(i.work)||groupIds.has(i.work))&&!issueIds.has(i.work)&&typeof i.issue==='string'&&i.issue.length<=500,'Unknown issue');issueIds.add(i.work);issues.push({id:i.work,source_note:i.issue})}
 return {schema_version:1,metric_definition_version:'RDE-005D-1',mode:'offline_candidate',provenance:{registry_git_blob:blob,registry_revision:sourceRevision,census_source_revision:raw.source_commit,source_pages:sources.size,live_verification_at:null},metrics:{work_or_series_records:works.length,featured_records:works.filter(w=>w.featured).length,storefront_urls:seenUrls.size,platform_listing_ids:offers.size,volume_subrecords:series.reduce((n,s)=>n+s.volumes,0),review_issues:issues.length,independently_live_verified_records:0,currently_available_works:null,sales:null,revenue:null},by_state:count,by_platform:pc,by_listing_language:lc,series,works,issues};
}
