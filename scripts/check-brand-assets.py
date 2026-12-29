#!/usr/bin/env python3
"""Audit RUNLU public cover assets and sharing metadata. Requires Pillow >= 11.3.
Default local only; --live performs one bounded GET per unique image, no retries.
Historical assets are inventoried but only currently used assets are blocking.
Report JSON is written outside the site checkout when --output is specified.
"""
import argparse, base64, concurrent.futures, hashlib, io, json, re, sys
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from xml.etree import ElementTree as ET
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://runlu.ca/'
BOOK_DIRS = ('book/', 'assets/books/', 'after-threshold/', 'evidence/', 'last-one-to-leave/', 'night-has-warmth/')
EXCLUDE = {'.git', 'drafts', 'docs', 'releases', 'research', 'tests', 'node_modules'}
META = {'og:image','og:image:secure_url','twitter:image','twitter:image:src'}
FORMATS = {'.jpg':'JPEG', '.jpeg':'JPEG', '.png':'PNG', '.webp':'WEBP', '.avif':'AVIF', '.gif':'GIF', '.svg':'SVG'}
LIMIT = 12*1024*1024

class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.meta=[]; self.img=[]; self.shop=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='meta' and a.get('property',a.get('name','')).lower() in META:
            self.meta.append((a.get('property',a.get('name')),a.get('content','')))
        if tag=='img' and a.get('src'):
            self.img.append((a['src'], a.get('alt','')))
        if tag=='a' and re.search(r'books\.apple\.com|books\.google\.com|play\.google\.com/store/books|readmoo\.com',a.get('href','')):
            self.shop.append(a['href'])

def inspect(data, ext):
    sha=hashlib.sha256(data).hexdigest()
    if ext=='.svg':
        root=ET.fromstring(data)
        if root.tag!='{http://www.w3.org/2000/svg}svg': raise ValueError('not an SVG root')
        return {'format':'SVG','viewBox':root.get('viewBox'),'sha256':sha,'bytes':len(data)}
    with Image.open(io.BytesIO(data)) as im:
        im.verify()
    with Image.open(io.BytesIO(data)) as im:
        im.load()
        fmt=im.format
        if ext in FORMATS and FORMATS[ext]!=fmt: raise ValueError(f'extension {ext} != decoded format {fmt}')
        return {'format':fmt,'width':im.width,'height':im.height,'sha256':sha,'bytes':len(data)}
def safe_inspect(data, ext):
    try:return {'ok':True,**inspect(data,ext)}
    except Exception as e:return {'ok':False,'error':str(e),'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
def repo_path(url):
    u=urlsplit(url)
    if u.netloc not in ('runlu.ca','www.runlu.ca'):return None
    p=(ROOT/unquote(u.path.lstrip('/'))).resolve()
    return p if p.is_relative_to(ROOT) else None

def live_get(url):
    try:
        with urlopen(Request(url,headers={'User-Agent':'RUNLU-Brand-Asset-Audit/1.0','Accept':'image/*,*/*;q=0.5'}),timeout=18) as r:
            mime=r.headers.get_content_type(); status=r.status; data=r.read(LIMIT+1)
            if len(data)>LIMIT:raise ValueError('image exceeds audit safety limit')
            d=safe_inspect(data,Path(urlsplit(url).path).suffix.lower())
            return {'status':status,'mime':mime,'final_url':r.url,**d,'ok':status==200 and mime.startswith('image/') and d['ok']}
    except HTTPError as e:return {'ok':False,'status':e.code,'mime':e.headers.get_content_type(),'error':str(e)}
    except Exception as e:return {'ok':False,'status':None,'error':str(e)}

def audit(live=False):
    refs=defaultdict(list); shop_pages={}; embedded=[]; pages=0
    for f in sorted(ROOT.rglob('*.html')):
        rel=f.relative_to(ROOT).as_posix()
        if any(x in EXCLUDE for x in f.relative_to(ROOT).parts):continue
        p=Page();p.feed(f.read_text(encoding='utf-8',errors='replace'));pages+=1
        page_url=urljoin(BASE,rel)
        if p.shop:shop_pages[rel]=sorted(set(p.shop))
        for k,v in p.meta:
            if v:refs[urljoin(page_url,v)].append({'page':rel,'kind':k})
        for v,alt in p.img:
            if rel.startswith(BOOK_DIRS) or rel in ('index.html','poetry.html') or 'assets/books/' in v or 'cover' in v.lower():
                if v.startswith('data:image/'):
                    ext='.'+v.split('/')[1].split(';')[0].replace('jpeg','jpg')
                    try: rec=safe_inspect(base64.b64decode(v.split(',',1)[1],validate=True),ext)
                    except Exception as e:rec={'ok':False,'error':str(e)}
                    embedded.append({'page':rel,'kind':'inline-image',**rec})
                elif not v.startswith('data:'):refs[urljoin(page_url,v)].append({'page':rel,'kind':'img'})
    # Runtime localized assets and actual CSS-declared brand image.
    for name in ('localized-book-covers.js','book/lost-meridian/book.js','last-one-to-leave/cover-language.js'):
        f=ROOT/name
        for v in re.findall(r"""['"`]([^'"`\s]*cover[^'"`\s]*\.(?:jpg|webp|png|avif|svg)(?:\?[^'"`\s]*)?)['"`]""", f.read_text()):
            if '${' in v:continue
            refs[urljoin(urljoin(BASE,name),v)].append({'page':name,'kind':'runtime-cover'})
    for v in re.findall(r'url\(["\']?([^"\')]*runlu-hero[^"\')]+)',(ROOT/'styles.css').read_text()):
        refs[urljoin(BASE,v)].append({'page':'styles.css','kind':'css-brand'})
    local=[]; remote=[]
    for url, sources in sorted(refs.items()):
        p=repo_path(url)
        if p is None:
            remote.append({'url':url,'refs':sources,'note':'external or media host; not scanned by default'});continue
        d=safe_inspect(p.read_bytes(),p.suffix.lower()) if p.is_file() else {'ok':False,'error':'missing file'}
        local.append({'url':url,'path':p.relative_to(ROOT).as_posix(),'refs':sources,**d})
    # Also inventory inactive source files (preserve; not a blocking repair if unreferenced).
    inventory=[]
    active={x['path'] for x in local}
    for f in sorted(ROOT.rglob('*')):
        rel=f.relative_to(ROOT).as_posix()
        if not f.is_file() or f.suffix.lower() not in FORMATS or not rel.startswith(BOOK_DIRS):continue
        rec=safe_inspect(f.read_bytes(),f.suffix.lower())
        inventory.append({'path':rel,'active':rel in active,**rec})
    chunks=[]
    for lang in ('en','zh','fr','es'):
        try:
            values=[re.search(r"\[\d+\]='([^']+)'",(ROOT/f'book/lost-meridian/cover-chunks-{lang}-{i}.js').read_text())[1] for i in (1,2)]
            d=safe_inspect(base64.b64decode(''.join(values),validate=True),'.avif')
        except Exception as e:d={'ok':False,'error':str(e)}
        chunks.append({'language':lang,**d})
    live_results=[]
    if live:
        # Only same-origin image references; no R2 or external stores.
        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
            for x,d in zip(local,pool.map(live_get,[x['url'] for x in local])):
                live_results.append({'url':x['url'],**d})
    return {'html_pages_scanned':pages,'shop_link_pages':shop_pages,'references':local,'external_refs':remote,
        'book_asset_inventory':inventory,'embedded_images':embedded,'historical_chunks':chunks,'live':live_results}

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--live',action='store_true');ap.add_argument('--output',type=Path);args=ap.parse_args()
    report=audit(args.live)
    if args.output:args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    bad=[x for x in report['references']+report['embedded_images']+report['live'] if not x['ok']]
    print(f"HTML={report['html_pages_scanned']}; same-origin references={len(report['references'])}; book files={len(report['book_asset_inventory'])}; embedded={len(report['embedded_images'])}; live={len(report['live'])}; blocking failures={len(bad)}")
    for x in bad:print(x.get('url',x.get('page')),x.get('error','wrong MIME/status'), x.get('status',''))
    sys.exit(bool(bad))
