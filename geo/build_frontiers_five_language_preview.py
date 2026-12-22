"""Build a self-contained offline Frontiers preview, never edit the source page."""
import hashlib, html, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def build(root=ROOT):
    raw=(root/'frontiers.html').read_bytes()
    data=json.loads((root/'geo/frontiers-zh-hant-candidate.json').read_text())
    sha=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    if sha!=data['sourceBlobSha'] or data['releaseApproved'] is not False: raise ValueError('source or release mismatch')
    source=raw.decode()
    entries=data['entries']
    matches=list(re.finditer(r'data-zh="([^"]*)"',source))
    if len(matches)!=len(entries) or any(e['id']!=i+1 or e['source']!=m[1] or not e['translation'].strip() for i,(m,e) in enumerate(zip(matches,entries))): raise ValueError('translation mapping mismatch')
    it=iter(entries)
    source=re.sub(r'data-zh="([^"]*)"',lambda m:m[0]+' data-zh-hant="'+html.escape(next(it)['translation'],quote=True)+'"',source)
    source=re.sub(r'<script\b[^>]*>.*?</script>', '',source,flags=re.S|re.I)
    source=re.sub(r'<link\b[^>]*>', '',source,flags=re.I)
    source=re.sub(r'<meta\s+property="og:[^>]*>', '',source)
    source=source.replace('<head>','<head><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'">',1)
    source=source.replace('<option value="zh">中文</option>','<option value="zh">简体中文</option><option value="zh-Hant">繁體中文</option>',1)
    css=(root/'styles.css').read_text()+'\n'+(root/'frontiers.css').read_text()
    # Offline preview: suppress external CSS resources.
    css=re.sub(r'@import[^;]*;', '',css,flags=re.I)
    css=re.sub(r'url\([^)]*\)', 'none',css,flags=re.I)
    source=source.replace('</head>','<style>'+css.replace('</style','<\\/style')+'</style></head>',1)
    source=re.sub(r'(<a\b[^>]*?)\s+href="([^"]*)"',lambda m:m[1]+' data-original-href="'+html.escape(m[2],quote=True)+'" href="#"',source,flags=re.I)
    source=re.sub(r'(<(?:img|source)\b[^>]*?)\s+(?:src|srcset)="[^"]*"','\\1',source,flags=re.I)
    source,n=re.subn(r'(<body\b[^>]*>)',lambda m:m[0]+'<aside style="padding:12px;text-align:center;background:#eee;color:#222">OFFLINE REVIEW · 五語候選預覽 · Links disabled</aside>',source,count=1,flags=re.I)
    if n!=1: raise ValueError('preview banner insertion failed')
    blocks=json.loads("[[\"<h1>值得理解的前沿思想。</h1><p class=\\\"view-lead\\\">我们不追逐每一条新闻，而是持续记录那些可能悄然改变我们对技术、医学与世界理解的重要研究与思想。</p>\",\"<h1>值得理解的前沿思想。</h1><p class=\\\"view-lead\\\">我們不追逐每一則新聞，而是持續記錄那些可能悄然改變我們對科技、醫學與世界理解的重要研究與思想。</p>\"],[\"<p class=\\\"section-kicker\\\">编辑原则</p><h2>做桥梁，不做成果的占有者。</h2><p>尊重原创，准确解释，说明局限，把读者带回研究者与原始资料。</p>\",\"<p class=\\\"section-kicker\\\">編輯原則</p><h2>做橋梁，不做成果的占有者。</h2><p>尊重原創，準確解釋，說明局限，讓讀者回到研究者與原始資料。</p>\"],[\"<h2>最新的一步。</h2>\",\"<h2>最新的一步。</h2>\"],[\"<h2>一个轻目录，可以容纳不断增长的独立文章。</h2><p>总目录保持轻量，内容库持续增长。新的 VIEW 文章以独立页面发布，再加入这里。</p>\",\"<h2>一個輕量目錄，可以容納不斷增長的獨立文章。</h2><p>總目錄保持輕量，內容庫持續增長。新的 VIEW 文章以獨立頁面發布，再加入這裡。</p>\"],[\"<strong>结构说明。</strong><p>VIEW 001–010 已原封不动保存在创刊归档中；从 VIEW 011 起采用独立文章页。以后增加新内容，只更新小型目录，不再把这个入口页越堆越大。</p>\",\"<strong>結構說明。</strong><p>VIEW 001–010 已原封不動保存在創刊歸檔中；從 VIEW 011 起採用獨立文章頁。以後增加新內容，只更新小型目錄，不再把這個入口頁越堆越大。</p>\"]]")
    for old,new in blocks:
        pattern=r'(<div class="copy-block copy-zh([^"]*)">'+re.escape(old)+r'</div>)'
        source,n=re.subn(pattern,lambda m:m[0]+'<div class="copy-block copy-zh-hant'+m[2]+'">'+new+'</div>',source)
        if n!=1: raise ValueError('copy block mismatch')
    source=source.replace('</head>',"<style>html[data-runlu-language='zh-Hant'] .copy-zh-hant{display:block}</style></head>",1)
    for ident in ('viewLatest','viewCatalog'):
        source,n=re.subn(r'(<div id="'+ident+r'"[^>]*>)</div>',r'\1<p>Offline preview: dynamic catalog not loaded.</p></div>',source)
        if n!=1: raise ValueError('catalog placeholder mismatch')
    module=(root/'geo/core-language-compatibility.mjs').read_text().replace('export ','')
    script=module+"""
const select=document.querySelector('[data-runlu-language-select]');
const key='runlu_geo_frontiers_preview_language';
function apply(value){
 const choice=resolvePreference(value,LANGUAGES);
 document.documentElement.lang=choice.htmlLang;
 document.documentElement.dataset.runluLanguage=choice.effective;
 select.value=choice.effective;
 for(const el of document.querySelectorAll('[data-en]')){
   const attrs=Object.fromEntries([...el.attributes].filter(a=>a.name.startsWith('data-')).map(a=>[a.name.slice(5),a.value]));
   const t=translate(attrs,choice.effective);
   el.textContent=t.text;
   el.lang=HTML_LANG[t.language];
 }
 select.setAttribute('aria-label',({en:'Choose language',zh:'选择语言','zh-Hant':'選擇語言',fr:'Choisir la langue',es:'Elegir idioma'})[choice.effective]);
}
let saved='en';try{saved=localStorage.getItem(key)||'en'}catch{}
apply(saved);
select.addEventListener('change',()=>{try{localStorage.setItem(key,select.value)}catch{}apply(select.value)});
document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()});
"""
    return source.replace('</body>','<script>'+script+'</script></body>',1)
if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--output',required=True);a=p.parse_args()
    out=Path(a.output).resolve()
    if out.is_relative_to(ROOT): raise ValueError('output must be outside repository')
    result=build()
    with out.open('x',encoding='utf-8') as f:f.write(result)
