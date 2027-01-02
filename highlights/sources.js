// Public sources only. Parse data as text, never run source scripts or insert HTML.
(function(){
  'use strict';
  function evidence(row){
    const [page,key]=row.href.split('#');
    if(page==='book/' && key)return 'book/index.html';
    if(page==='digital.html' && key)return page;
    if(page==='knowledge/tools/think5.html'||/^knowledge\/articles\/RK-\d{4}\.html$/.test(page))return 'knowledge/index.html';
    if(page==='documentaries/')return 'documentaries/index.html';
    if(page==='music/anthems/'||page==='brand-film/')return page+'release.js';
    return null;
  }
  function media(path,text){
    const anthem=path.startsWith('music/');
    const source=text.replace(/^\s*\/\/[^\n]*\n/,'').trim();
    const match=anthem?
      source.match(/^window\.RUNLUAnthemRelease\s*=\s*Object\.freeze\((\{.*\})\);$/s):
      source.match(/^window\.RUNLUBrandFilmRelease\s*=\s*Object\.freeze\(\{approved:true,\s*editions:Object\.freeze\((\{.*\})\)\}\);$/s);
    if(!match)return false;
    const data=JSON.parse(match[1]);
    if(anthem&&data.approved!==true)return false;
    const editions=anthem?data.editions:data;
    return ['zh','en'].every(lang=>{
      const entry=editions?.[lang];
      const video=anthem?entry?.video:entry;
      return /^https:\/\/media\.runlu\.ca\/videos\/[\w./-]+\.mp4$/.test(video) &&
        (!anthem||(entry.sync===true && /^https:\/\/media\.runlu\.ca\/videos\/[\w./-]+\.mp3$/.test(entry.audio)));
    });
  }
  function resolve(row,text){
    const path=evidence(row);
    if(!path)return row;
    if(!text)return null;
    if(path.endsWith('.js'))return media(path,text)?row:null;
    const html=text.replace(/<!--[\s\S]*?-->/g,'');
    if(/<meta[^>]*name=["']robots["'][^>]*noindex/i.test(html))return null;
    if(path==='knowledge/index.html'){
      if(row.href==='knowledge/tools/think5.html')return html.includes('a.href="./tools/think5.html?lang="')?row:null;
      const guides=html.match(/const GUIDES\s*=\s*(\[[\s\S]*?\])\s*;/);
      const id=row.href.split('/').pop().split('.')[0];
      // The first two legacy records are JavaScript literals. Read only strict JSON lines.
      const line=guides&&guides[1].split('\n').map(s=>s.trim()).find(s=>s.startsWith('{"id":"'+id+'"'));
      const guide=line&&JSON.parse(line.replace(/,$/,''));
      if(!guide)return null;
      const titles=['en','zh','fr','es'].map(l=>guide.titles[l]);
      return titles.every(t=>typeof t==='string'&&t.trim())?{...row,titles}:null;
    }
    const body=html.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
    if(path==='documentaries/index.html')
      return ['zh','en'].every(l=>body.includes('href="../watch/dongying-bird-waves-'+l+'.html"'))?row:null;
    const key=row.href.split('#')[1];
    const app=path==='digital.html';
    const cards=body.match(app?/<article\b[^>]*>[\s\S]*?<\/article>/gi:/<section\b(?=[^>]*class="published-book-feature")[^>]*>[\s\S]*?<\/section>/gi)||[];
    const card=cards.find(c=>c.split('>')[0].includes(' id="'+key+'"'));
    if(!card)return null;
    const tag=card.split('>')[0];
    if(/\shidden\b|aria-hidden="true"|display:\s*none/i.test(tag))return null;
    if(app){
      const store=card.match(/href="https:\/\/apps\.apple\.com\/ca\/app\/([a-z0-9-]+)\/id\d+"/);
      if(!tag.includes('class="app-release-card"')||store?.[1]!==key||
         !/<p class="product-state" data-en="iOS [\d.]+ · Available on the App Store"/.test(card))return null;
      const heading=card.match(/<h3\b[^>]*>/)?.[0]||'';
      const titles=['en','zh','fr','es'].map(l=>heading.split('data-'+l+'="')[1]?.split('"')[0]);
      return titles.every(t=>t?.trim())?{...row,titles}:null;
    }
    const date=tag.match(/data-book-release="(\d{4}-\d\d-\d\d)"/)?.[1];
    if(!date||!tag.includes('class="published-book-feature"')||
       !/href="https:\/\/(books\.apple\.com\/|play\.google\.com\/store\/books\/)/.test(card))return null;
    return row.stage==='released'?{...row,date}:row;
  }
  async function reconcile(rows,read,validate){
    const requests=new Map();
    const results=await Promise.all(rows.map(async row=>{
      try{
        validate([row],'9999-12-31');
        const path=evidence(row);
        if(!path)return row;
        if(!requests.has(path))requests.set(path,read(path));
        const result=resolve(row,await requests.get(path));
        if(result)validate([result],'9999-12-31');
        return result;
      }catch{return null}
    }));
    return results.filter(Boolean);
  }
  if(typeof module==='object'&&module.exports)module.exports={reconcile,evidence};
  else window.runluPublicMilestones=reconcile;
})();
