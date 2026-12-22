"""Build a self-contained offline About preview, never edit the source page."""
import hashlib, html, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def build(root=ROOT):
    raw=(root/'about-runlu.html').read_bytes()
    data=json.loads((root/'geo/about-zh-hant-candidate.json').read_text())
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
    source=source.replace('<head>','<head><meta name="robots" content="noindex,nofollow">',1)
    source=source.replace('<option value="zh">中文</option>','<option value="zh">简体中文</option><option value="zh-Hant">繁體中文</option>',1)
    css=(root/'styles.css').read_text()
    # Offline preview: suppress external CSS resources.
    css=re.sub(r'@import[^;]*;', '',css,flags=re.I)
    css=re.sub(r'url\([^)]*\)', 'none',css,flags=re.I)
    source=source.replace('</head>','<style>'+css.replace('</style','<\\/style')+'</style></head>',1)
    source=re.sub(r'(<a\b[^>]*?)\s+href="([^"]*)"',lambda m:m[1]+' data-original-href="'+html.escape(m[2],quote=True)+'" href="#"',source,flags=re.I)
    source=re.sub(r'(<(?:img|source)\b[^>]*?)\s+(?:src|srcset)="[^"]*"','\\1',source,flags=re.I)
    source,n=re.subn(r'(<body\b[^>]*>)',lambda m:m[0]+'<aside style="padding:12px;text-align:center;background:#eee;color:#222">OFFLINE REVIEW · 五語候選預覽 · Links disabled</aside>',source,count=1,flags=re.I)
    if n!=1: raise ValueError('preview banner insertion failed')
    module=(root/'geo/core-language-compatibility.mjs').read_text().replace('export ','')
    script=module+"""
const select=document.querySelector('[data-runlu-language-select]');
const key='runlu_geo_about_preview_language';
function apply(value){
 const choice=resolvePreference(value,LANGUAGES);
 document.documentElement.lang=choice.htmlLang;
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
