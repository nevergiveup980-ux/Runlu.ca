"""Create a single-file, local-only review copy from the V3 player modules."""
import argparse
import hashlib
import re
from pathlib import Path
from html import escape

ROOT = Path(__file__).resolve().parent
ENTRY = 'preview.mjs'
IMPORT = re.compile(r"^import\s*\{([^}]+)\}\s*from\s*'\./([a-z-]+\.mjs)';\s*$", re.M)
EXPORT = re.compile(r'^export\s+(?:function|const)\s+(\w+)', re.M)

# The standalone file never reads or sets the website-wide preference.
BRIDGE = """(() => {
  const key='runlu_music_v3_offline_language';
  const available=['en','zh','fr','es'];
  let current='en';
  try { const saved=localStorage.getItem(key); if(available.includes(saved))current=saved; } catch {}
  const select=document.getElementById('language');
  window.RUNLULanguage={get:()=>current};
  select.addEventListener('change',()=>{
    if(!available.includes(select.value))return;
    current=select.value;
    try{localStorage.setItem(key,current)}catch{}
    window.dispatchEvent(new CustomEvent('runlu:languagechange',{detail:{language:current}}));
  });
})();"""

def build(output, commit):
    visited = set()
    ordered = []
    def visit(name):
        if name in visited:
            return
        visited.add(name)
        source = (ROOT / name).read_text(encoding='utf-8')
        for match in IMPORT.finditer(source):
            visit(match[2])
        ordered.append((name, source))
    visit(ENTRY)
    chunks = ['(()=>{\n"use strict";\nconst modules=Object.create(null);']
    for name, source in ordered:
        exports=EXPORT.findall(source)
        code=IMPORT.sub(lambda m: 'const {'+m[1]+'}=modules['+repr(m[2])+'];',source)
        code=re.sub(r'^export\s+(?=(?:function|const)\s)', '', code, flags=re.M)
        if re.search(r'^\s*(?:import|export)\b',code,re.M):
            raise ValueError('unsupported module syntax: '+name)
        chunks.append('modules['+repr(name)+']=(()=>{\n'+code+'\nreturn {'+','.join(exports)+'};\n})();')
    chunks.append('})();')
    js='\n'.join(chunks)
    if re.search(r'</script',js,re.I):
        raise ValueError('unexpected script terminator')
    html=(ROOT/'preview.html').read_text(encoding='utf-8')
    css=(ROOT/'preview.css').read_text(encoding='utf-8')
    assert html.count('<link rel="stylesheet" href="./preview.css">')==1
    assert html.count('<script src="../../runlu-language.js"></script>')==1
    assert html.count('<script type="module" src="./preview.mjs"></script>')==1
    assert not re.search(r'</style',css,re.I)
    html=html.replace('<link rel="stylesheet" href="./preview.css">','<style>'+css+'</style>')
    html=html.replace('<script src="../../runlu-language.js"></script>','<script>'+BRIDGE+'</script>')
    html=html.replace('<script type="module" src="./preview.mjs"></script>','<script>'+js+'</script>')
    html=html.replace('<body class="no-custom">','<body class="no-custom"><noscript>JavaScript is required. 请使用支持 JavaScript 的浏览器打开本地预览。</noscript>')
    manifest='; '.join(name+'='+hashlib.sha256(source.encode()).hexdigest() for name,source in ordered)
    html=html.replace('<!doctype html>','<!doctype html>\n<!-- RMS-V3-007J-R1 · '+escape(commit)+' · '+manifest+' -->',1)
    assert not re.search(r'<(?:script|link)\b[^>]*\b(?:src|href)=',html,re.I)
    output.write_text(html,encoding='utf-8')
    print(f'Built {len(ordered)} modules, {output.stat().st_size} bytes')

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('output',type=Path)
    ap.add_argument('--commit',default='local snapshot')
    args=ap.parse_args()
    build(args.output,args.commit)
