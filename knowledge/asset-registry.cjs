// Read-only asset inventory and RK reservation shared with the offline allocator.
// Article visibility is a repository fact, not a production or review assertion.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const RK = /^RK-\d{4,}$/;
const read = (root, name) => fs.readFileSync(path.join(root, name), 'utf8');
const json = (root, name) => JSON.parse(read(root, name));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const requireId = id => { if (!RK.test(id)) throw Error('Invalid RK identity: '+id); return id; };

function articleInventory(root) {
  // Parse only the existing GUIDES declaration's ID fields, not executable HTML/JS.
  const index = read(root,'index.html');
  const declaration = index.match(/\bconst\s+GUIDES\s*=\s*\[([\s\S]*?)\];/);
  if (!declaration) throw Error('Cannot identify existing GUIDES registry; refusing unsafe ID allocation');
  const ids = [...declaration[1].matchAll(/(?:^|\{|,)\s*["']?id["']?\s*:\s*["']([^"']+)["']/g)].map(m=>requireId(m[1]));
  if (!ids.length && declaration[1].trim()) throw Error('Cannot parse GUIDES registry');
  if (new Set(ids).size !== ids.length) throw Error('Duplicate guide IDs');
  const actual = fs.readdirSync(path.join(root,'articles'), {withFileTypes:true})
    .filter(f=>f.isFile() && /^RK-\d{4,}\.html$/.test(f.name)).map(f=>f.name.slice(0,-5));
  for (const id of ids) if (!actual.includes(id)) throw Error('Listed guide has no file: '+id);
  return [...new Set([...ids,...actual])].sort().map(id=>({id,listed:ids.includes(id),file:'articles/'+id+'.html'}));
}

function reservedIds(root, drafts, published) {
  const ids = new Set([...drafts,...published].map(r=>requireId(r.id)));
  for (const article of articleInventory(root)) ids.add(article.id);
  const history = path.join(root,'history');
  if (fs.existsSync(history)) for (const name of fs.readdirSync(history)) if (RK.test(name)) ids.add(name);
  return ids;
}
function nextId(root, drafts, published) {
  const numbers = [...reservedIds(root,drafts,published)].map(id=>Number(id.slice(3)));
  if (numbers.some(n=>!Number.isSafeInteger(n))) throw Error('RK number outside safe range');
  const next = Math.max(0,...numbers)+1;
  if (!Number.isSafeInteger(next)) throw Error('RK ID range exhausted');
  return 'RK-'+String(next).padStart(4,'0');
}

function inventory(root) {
  const drafts = json(root,'data/records.json');
  const published = json(root,'data/published.json').entries;
  const catalog = json(root,'data/asset-catalog.json');
  const guides = articleInventory(root);
  const identities = reservedIds(root,drafts,published);
  const classify = id => {
    const pair = catalog.topics[id];
    if (!pair) return {industry:'unclassified',subject:'unclassified'};
    if (!Array.isArray(catalog.taxonomy[pair[0]]) || !catalog.taxonomy[pair[0]].includes(pair[1])) throw Error('Invalid classification: '+id);
    return {industry:pair[0],subject:pair[1]};
  };
  const rows=[];
  for (const [dataset,records] of [['draft',drafts],['published',published]]) {
    for (const r of records) {
      requireId(r.id);
      rows.push({asset_id:r.id+':reference:v'+r.version+':'+dataset,rk_id:r.id,type:'reference',...classify(r.id),title:r.titles.en,repository_state:dataset,record_status:r.status,version:r.version,source_file:dataset==='draft'?'data/records.json':'data/published.json',review_flags:{facts_verified:r.review?.facts_verified===true,license_verified:r.review?.license_verified===true,translations_verified:r.review?.translations_verified===true},content_sha256:sha(JSON.stringify(r)),review_status:'see_structure_and_ledger'});
    }
  }
  for (const a of guides) {
    rows.push({asset_id:a.id+':article',rk_id:a.id,type:'article',...classify(a.id),repository_state:a.listed?'listed_guide':'unlisted_article_file',source_file:a.file,content_sha256:sha(fs.readFileSync(path.join(root,a.file))),review_status:'not_inferred_from_listing'});
  }
  for (const child of catalog.children) {
    if (!identities.has(child.rk_id) || !['template','tool'].includes(child.type) || !/^[a-z0-9-]+$/.test(child.key)) throw Error('Invalid child asset: '+child.key);
    const artifactDigests = {};
    for (const file of child.evidence_files) {
      if (typeof file !== 'string' || path.isAbsolute(file) || file.split('/').includes('..') || file.includes('\\')) throw Error('Unsafe evidence path');
      artifactDigests[file] = sha(fs.readFileSync(path.join(root,file)));
    }
    rows.push({asset_id:child.rk_id+':'+child.type+':'+child.key,rk_id:child.rk_id,type:child.type,...classify(child.rk_id),title:child.title,repository_state:child.state,evidence_files:child.evidence_files,artifact_sha256:artifactDigests,review_status:'not_inferred_from_registration'});
  }
  if (new Set(rows.map(r=>r.asset_id)).size!==rows.length) throw Error('Duplicate asset identity');
  const counts=Object.fromEntries(['article','reference','template','tool'].map(type=>[type,rows.filter(r=>r.type===type).length]));
  return {schema_version:1,counts,listed_guides:guides.filter(x=>x.listed).length,structured_drafts:drafts.length,structured_published:published.length,reserved_rk_ids:[...identities].sort(),next_unreserved_rk_id:nextId(root,drafts,published),unclassified:rows.filter(x=>x.industry==='unclassified').map(x=>x.asset_id),assets:rows};
}
module.exports={articleInventory,reservedIds,nextId,inventory};
if (require.main===module) {
  try { console.log(JSON.stringify(inventory(__dirname),null,2)); }
  catch(error) { console.error(error.message); process.exitCode=1; }
}
