#!/usr/bin/env python3
"""Generate an isolated, four-language RUNLU shelf from reviewed candidate data."""
import argparse, base64, hashlib, html, io, json, posixpath, re
from pathlib import Path
from urllib.parse import urljoin, urlsplit

LANGS=('en','zh','fr','es')
BASE='https://runlu.ca/'
LABELS={
'preview':('Independent preview — not the live website','独立预览 · 尚未上线','Aperçu indépendant — hors production','Vista previa independiente — no publicada'),
'home':('Featured books','首页精选','Livres à découvrir','Libros destacados'),
'catalog':('All works','全部作品','Toutes les œuvres','Todas las obras'),
'shelf':('RUNLU Books','润庐书廊','Bibliothèque RUNLU','Biblioteca RUNLU'),
'intro':('Fiction, reflection and worlds imagined. Explore books and ongoing literary work.','小说、思考与想象的世界。探索润庐书籍与文学创作。','Fictions, réflexions et mondes imaginés. Découvrez les livres et les œuvres en cours.','Ficción, reflexión y mundos imaginados. Explora los libros y las obras en curso.'),
'notice':('Publication labels reflect the reviewed website records; current bookstore availability has not been independently checked.','出版标签依据已审查的网站记录，书店当前发行状态尚未独立核实。','Les statuts proviennent des pages examinées ; la disponibilité actuelle en librairie reste à vérifier.','Los estados proceden de las páginas revisadas; la disponibilidad actual en las tiendas no se ha verificado.'),
'details':('View original page','查看原有页面','Voir la page originale','Ver página original'),
'original':('Original book catalog','原有书籍目录','Catalogue original','Catálogo original'),
'local':('Find in the full shelf','在书廊中查看','Voir dans le catalogue','Ver en el catálogo'),
'home_count':('8 featured works','8 部精选作品','8 œuvres à découvrir','8 obras destacadas'),
'catalog_count':('23 work and series records','23 条作品及系列记录','23 œuvres et séries','23 obras y series'),
'no_cover':('','', '', ''),
'no_store':('No verified direct store link in the source records.','源记录暂无可确认的直接书店入口。','Aucun lien direct confirmé dans les sources.','Sin enlace directo confirmado en las fuentes.'),
'volumes':('Volume records','分卷记录','Tomes recensés','Volúmenes registrados'),
'edition':('Edition','版本','Édition','Edición'),
'unknown':('Language not confirmed','版本语言待确认','Langue à confirmer','Idioma por confirmar'),
'store':('Bookstore link','书店入口','Lien librairie','Enlace a tienda'),
'site_claim_with_storefront':('Listed as published · store links','网站标注已出版 · 有书店入口','Publication indiquée · liens librairie','Publicación indicada · enlaces'),
'site_claim_without_storefront':('Publication listed · link missing','网站标注已出版 · 缺直接链接','Publication indiquée · lien manquant','Publicación indicada · falta enlace'),
'storefront_link_only':('Store link · status unconfirmed','有书店入口 · 状态待核实','Lien librairie · statut à confirmer','Enlace a tienda · estado por confirmar'),
'completed_publication_unconfirmed':('Manuscript complete · publication unconfirmed','已完稿 · 发行待核实','Manuscrit achevé · publication à confirmer','Manuscrito completo · publicación por confirmar'),
'explicitly_unpublished':('Not yet published','尚未出版','Non publié','Aún no publicado'),
'conflicting_publication_evidence':('Publication evidence unresolved','出版资料存在差异 · 待核实','Données de publication à clarifier','Datos de publicación por aclarar'),
}
LABELS.update({'home_count_fmt':('{n} featured works','{n} 部精选作品','{n} œuvres à découvrir','{n} obras destacadas'),'catalog_count_fmt':('{n} work and series records','{n} 条作品及系列记录','{n} œuvres et séries','{n} obras y series')})
EDITION={'en':('English','英文','Anglais','Inglés'),'zh':('Chinese','中文','Chinois','Chino'),'zh-Hans':('Simplified Chinese','简体中文','Chinois simplifié','Chino simplificado'),'zh-Hant':('Traditional Chinese','繁体中文','Chinois traditionnel','Chino tradicional')}
STORE={'apple':'Apple Books','google':'Google Books','readmoo':'Readmoo'}

def esc(x):return html.escape(str(x),quote=True)
def langcopy(d):
    return ''.join(f'<span class="rde-copy rde-{l}" lang="{l}">{esc(d[l])}</span>' for l in LANGS)
def label(k,**kwargs):return langcopy(dict(zip(LANGS,(text.format(**kwargs) for text in LABELS[k]))))
def safe_url(url):
    dest=urljoin(BASE,url);u=urlsplit(dest)
    if u.scheme!='https' or u.username or u.password or u.hostname not in {'runlu.ca','books.apple.com','books.google.com','play.google.com','readmoo.com'}:raise ValueError('Unexpected URL '+url)
    return dest
def anchor(url,text,cls='action',source=None):
    return f'<a class="{cls}" href="{esc(safe_url(url))}"'+(f' data-source-href="{esc(source)}"' if source is not None else '')+f' target="_blank" rel="noopener noreferrer">{text}</a>'
def cover_path(ref):
    src=ref.get('src')
    if not src:return None
    s=urlsplit(src)
    if s.scheme or s.netloc:return None
    path=posixpath.normpath(s.path.lstrip('/') if s.path.startswith('/') else posixpath.join(posixpath.dirname(ref['source']),s.path))
    return path if not path.startswith('../') else None
def blob_sha(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def image_map(reg,manifest,assets,embed):
    entries={x['path']:x['sha'] for x in manifest if x['status']=='verified'}
    pics={}
    for w in reg['works']:
        for ref in w.get('image_references_unverified',[]):
            p=cover_path(ref)
            if p not in entries:continue
            f=assets/p;raw=f.read_bytes()
            if blob_sha(raw)!=entries[p]:raise ValueError('Cover hash mismatch '+p)
            if p not in pics:
                if embed:
                    from PIL import Image
                    im=Image.open(io.BytesIO(raw));im.thumbnail((400,600))
                    b=io.BytesIO();im.convert('RGB').save(b,format='WEBP',quality=83)
                    pics[p]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
                else:pics[p]=BASE+p
    return pics
def picture(w,pics):
    p=next((x for ref in w.get('image_references_unverified',[]) if (x:=cover_path(ref)) in pics),None)
    if p is None:return ''
    return f'<img class="cover" src="{esc(pics[p])}" data-cover-path="{esc(p)}" alt="{esc(w["titles"]["en"])}" width="150" height="225" decoding="async">'
def title(w):return '<h3>'+langcopy(w['titles'])+'</h3>'
def badge(w):return '<p class="state '+esc(w['state'])+'">'+label(w['state'])+'</p>'
def homepage(w,seed,pics):
    card=seed['homepage_card']; a=[b for b in card['localized_copy'] if b['tag']=='a']
    if len(a)!=len(card['links']):raise ValueError('Link labels not aligned '+w['id'])
    copy=''.join('<p class="description">'+langcopy(b['languages'])+'</p>' for b in card['localized_copy'] if b['tag'] in ('p','div') and not b['text'].startswith('RUNLU PUBLISHING'))
    actions=''.join(anchor(h,langcopy(b['languages']),source=h) for h,b in zip(card['links'],a))
    return f'<article class="card featured" data-work="{esc(w["id"])}">{picture(w,pics)}<div class="body">{title(w)}{badge(w)}{copy}<div class="actions">{actions}</div><a class="local" href="#work-{esc(w["id"])}">{label("local")} →</a></div></article>'
def offer_label(offer,url):
    platform=offer['platform_id'].split(':')[0]
    brand='Google Play Books' if urlsplit(url).hostname=='play.google.com' else STORE[platform]
    lang=EDITION.get(offer.get('edition_language'))
    return esc(brand)+' · '+(langcopy(dict(zip(LANGS,lang))) if lang else label('unknown'))
def catalog(w,seed,pics,source_paths):
    urls=[]
    for o in w['offers']:
        for u in o['urls']:urls.append(anchor(u,offer_label(o,u),source=u))
    details=[p for p in w['source_paths'] if p not in ('index.html','book/index.html')]
    if seed and seed.get('homepage_card'):
        known=[u for u in seed['homepage_card']['links'] if not u.startswith('https://') and u.startswith('book/')]
        details=list(dict.fromkeys(known+details))
    details=[p for p in details if p in source_paths or p.startswith('book/')]
    original=''.join(anchor(p,label('details'),cls='original-link',source=p) for p in details) or anchor('book/',label('original'),cls='original-link')
    volumes='<p class="volumes">'+label('volumes')+': '+str(len(w['volumes']))+'</p>' if w.get('volumes') else ''
    return f'<article class="card catalog-card" data-work="{esc(w["id"])}" id="work-{esc(w["id"])}">{picture(w,pics)}<div class="body">{title(w)}{badge(w)}{volumes}<div class="actions">{"".join(urls) if urls else "<p class=missing>"+label("no_store")+"</p>"}</div><div class="details">{original}</div></div></article>'
CSS="""
:root{color-scheme:light;--ink:#233243;--muted:#586569;--gold:#a37d38;--paper:#f8f6ef;--line:#dcd8ca}
*{box-sizing:border-box}body{margin:0;background:#fbfaf6;color:var(--ink);font:15px/1.6 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
.rde-radio{position:absolute;opacity:0;width:1px;height:1px;overflow:hidden}.rde-copy{display:none}
#lang-en:checked~.shell .rde-en,#lang-zh:checked~.shell .rde-zh,#lang-fr:checked~.shell .rde-fr,#lang-es:checked~.shell .rde-es{display:inline}
.shell{max-width:1220px;margin:auto;padding:0 26px 54px}.preview{background:#142b3e;color:#fff;text-align:center;margin:0 -26px;padding:9px 16px;font-size:12px;letter-spacing:.02em}
header{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:21px 0;border-bottom:1px solid var(--line)}
.brand{font-size:20px;font-weight:750;letter-spacing:.13em}.languages{display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end}.languages label{font-size:13px;padding:6px 11px;border:1px solid var(--line);border-radius:99px;cursor:pointer;white-space:nowrap;min-height:36px;display:flex;align-items:center}
#lang-en:checked~.shell label[for=lang-en],#lang-zh:checked~.shell label[for=lang-zh],#lang-fr:checked~.shell label[for=lang-fr],#lang-es:checked~.shell label[for=lang-es]{background:var(--ink);color:#fff;border-color:var(--ink)}
#lang-en:focus-visible~.shell label[for=lang-en],#lang-zh:focus-visible~.shell label[for=lang-zh],#lang-fr:focus-visible~.shell label[for=lang-fr],#lang-es:focus-visible~.shell label[for=lang-es]{outline:3px solid #b38b48;outline-offset:2px}
.hero{padding:42px 0 26px}.hero h1{font-size:clamp(36px,5.7vw,63px);line-height:1.1;font-weight:650;letter-spacing:-.035em;margin:0 0 12px;overflow-wrap:anywhere}.hero p{color:var(--muted);font-size:17px;max-width:68ch;margin:0 0 16px}nav{display:flex;gap:10px;flex-wrap:wrap}nav a{color:var(--ink);text-decoration:none;border-bottom:1px solid var(--gold);padding:3px 0}
.notice{font-size:13px;color:#5e5545;padding:11px 15px;background:#f1ecdd;border-left:3px solid var(--gold);margin:0 0 30px}
.section-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px;margin:30px 0 14px}.section-head h2{font-size:clamp(23px,3vw,32px);font-weight:650;margin:0}.count{color:var(--muted);font-size:13px;text-align:right}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.card{min-width:0;background:#fffefa;border:1px solid var(--line);border-radius:14px;padding:20px;display:flex;gap:18px;align-items:flex-start;scroll-margin-top:12px}
.cover{width:110px;height:auto;max-height:176px;object-fit:contain;flex:none;border-radius:3px;box-shadow:0 4px 9px #23324318}
.body{min-width:0;flex:1}.card h3{margin:0 0 7px;font-size:20px;line-height:1.25;letter-spacing:-.015em;overflow-wrap:anywhere;text-wrap:balance}.state{border-radius:4px;font-size:12px;color:#4b675c;background:#e8efe7;display:inline-block;padding:3px 7px;margin:0 0 10px;line-height:1.45}
.state:not(.site_claim_with_storefront){background:#f2ead9;color:#71571f}.state.explicitly_unpublished,.state.completed_publication_unconfirmed{background:#e9ecee;color:#4e5b66}
.description{margin:0 0 9px;font-size:14px;color:var(--muted);overflow-wrap:anywhere}.actions{display:flex;gap:6px;flex-wrap:wrap;align-items:flex-start}.action{display:inline-block;border:1px solid #ccc5b6;border-radius:7px;padding:6px 9px;color:#24354a;text-decoration:none;font-size:12px;line-height:1.4;max-width:100%;overflow-wrap:anywhere}.action:hover,.action:focus-visible{background:#e9e2d3}.details,.local{margin-top:10px}.original-link,.local{display:inline-block;color:#6d552d;font-size:13px;margin-right:10px;text-decoration:underline;text-underline-offset:3px}.missing,.volumes{font-size:13px;color:var(--muted);margin:3px 0 9px}.catalog-card .cover{width:92px;max-height:150px}.footer{margin-top:30px;border-top:1px solid var(--line);padding-top:14px;font-size:13px;color:var(--muted)}
@media(max-width:820px){.grid{grid-template-columns:1fr}.shell{padding:0 17px 40px}.preview{margin:0 -17px}.hero{padding:29px 0 21px}.card{padding:15px;gap:13px}.cover{width:95px;max-height:150px}.card h3{font-size:19px}}
@media(max-width:400px){.brand{font-size:16px}.languages{gap:4px}.languages label{font-size:11px;padding:5px 8px;min-height:34px}.card{gap:10px;padding:12px}.cover,.catalog-card .cover{width:76px;max-height:126px}.card h3{font-size:17px}}
"""
def generate(census,seed,manifest,assets,embed):
    if census['mode']!='offline_candidate':raise ValueError('Only candidate data permitted')
    works=census['works']; s={x['id']:x for x in seed['works']}; ids=[w['id'] for w in works]
    if len(ids)!=len(set(ids)) or any(not re.fullmatch(r'[a-z0-9-]+',x) for x in ids):raise ValueError('Invalid work IDs')
    home=[w for w in works if w['homepage_card']]
    if [w['id'] for w in home]!=[x['id'] for x in seed['works'] if x.get('homepage_card')]:raise ValueError('Featured records diverged')
    for w in works:
        if w.get('live_verified') is not False:raise ValueError('Live verification not established')
        if bool(w['offers'])!=(w['state'] in ('site_claim_with_storefront','storefront_link_only')):raise ValueError('State and storefront mismatch '+w['id'])
        if any(o['availability']!='not_live_verified' for o in w['offers']):raise ValueError('Unsupported offer availability')
    offers=[u for w in works for o in w['offers'] for u in o['urls']]
    if set(offers)!={u for x in census['sources'] for u in x['storefront_urls']}:raise ValueError('Offer inventory diverged')
    pics=image_map(census,manifest,assets,embed)
    radios=''.join(f'<input class="rde-radio" type="radio" name="language" id="lang-{l}" aria-label="{n}"'+(' checked' if l=='en' else '')+'>' for l,n in zip(LANGS,('English','中文','Français','Español')))
    choices=''.join(f'<label for="lang-{l}">{n}</label>' for l,n in zip(LANGS,('English','中文','Français','Español')))
    head='<header><div class="brand">RUNLU</div><div class="languages" role="group" aria-label="Language">'+choices+'</div></header>'
    sections='<section id="featured"><div class="section-head"><h2>'+label('home')+'</h2><span class="count">'+label('home_count_fmt',n=len(home))+'</span></div><div class="grid">'+''.join(homepage(w,s[w['id']],pics) for w in home)+'</div></section>'
    sections+='<section id="catalog"><div class="section-head"><h2>'+label('catalog')+'</h2><span class="count">'+label('catalog_count_fmt',n=len(works))+'</span></div><div class="grid">'+''.join(catalog(w,s.get(w['id']),pics,{x['path'] for x in census['sources']}) for w in works)+'</div></section>'
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>RDE-005C · RUNLU Books preview</title><style>'+CSS+'</style></head><body>'+radios+'<div class="shell"><div class="preview">'+label('preview')+'</div>'+head+'<main><div class="hero"><h1>'+label('shelf')+'</h1><p>'+label('intro')+'</p><nav><a href="#featured">'+label('home')+'</a><a href="#catalog">'+label('catalog')+'</a></nav></div><p class="notice">'+label('notice')+'</p>'+sections+'</main><footer class="footer">'+anchor('book/',label('original'))+'</footer></div></body></html>\n'
def main():
    p=argparse.ArgumentParser();p.add_argument('--census',default='data/book-census-candidate.json');p.add_argument('--seed',default='data/book-registry-candidate.json');p.add_argument('--covers',default='data/book-shelf-cover-manifest.json');p.add_argument('--assets',default='.');p.add_argument('--embed',action='store_true');p.add_argument('--output',required=True);a=p.parse_args()
    out=Path(a.output)
    if out.name!='RDE-005C-Book-Shelf-Preview.html':raise ValueError('Refuse to overwrite any production path: use the independent preview filename')
    load=lambda f:json.loads(Path(f).read_text(encoding='utf-8'))
    page=generate(load(a.census),load(a.seed),load(a.covers),Path(a.assets),a.embed)
    out.write_text(page,encoding='utf-8')
if __name__=='__main__':main()
