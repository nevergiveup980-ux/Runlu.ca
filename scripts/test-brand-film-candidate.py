#!/usr/bin/env python3
from pathlib import Path
from html.parser import HTMLParser
import json,re,datetime,xml.etree.ElementTree as ET
from PIL import Image
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'docs/brand-film/RBF-001A-candidate.json').read_text())
published=manifest['releaseState']=='published'
assert manifest['approved'] is published
assert manifest['releaseState'] in ('candidate','published')
class Page(HTMLParser):
 def __init__(self,p):
  super().__init__();self.tags=[];self.feed(p.read_text())
 def handle_starttag(self,tag,attrs):self.tags.append((tag,dict(attrs)))
for name in ('index.html','zh.html','en.html'):
 p=Page(root/'brand-film'/name)
 videos=[a for t,a in p.tags if t=='video']
 assert len(videos)==1 and 'src' not in videos[0] and videos[0]['preload']=='none'
 assert all(k in videos[0] for k in ('controls','playsinline','poster'))
 assert 'autoplay' not in videos[0]
 assert any(a.get('name')=='robots' and a.get('content')==('index,follow' if published else 'noindex,nofollow') for t,a in p.tags)
 assert any(a.get('property')=='og:image' for t,a in p.tags)
 assert {a['value'] for t,a in p.tags if t=='option'}=={'en','zh','zh-Hant','fr','es'}
 for t,a in p.tags:
  if 'data-en' in a: assert all(a.get('data-'+lang) for lang in ('zh','zh-hant','fr','es'))
for lang in ('zh','en'):
 p=root/'brand-film'/f'poster-{lang}.jpg'
 with Image.open(p) as im: im.load(); assert im.size==(1280,720)
 e=manifest['editions'][lang]
 assert (e['width'],e['height'],e['frameRate'])==(1280,720,25)
 assert re.fullmatch(r'[0-9a-f]{64}',e['sha256']) and e['priorVerifiedSource']['sha256']!=e['sha256']
 assert e['bytes'] in (64634076,64886277)
 x=e['videoObjectCandidate']
 assert x['@type']=='VideoObject'
 if published:
  assert datetime.datetime.fromisoformat(x['uploadDate'].replace('Z','+00:00')).tzinfo is not None
  assert e['publicVerification']['verifiedSHA256']==e['sha256']
  assert e['publicVerification']['httpStatus']==200 and e['publicVerification']['rangeStatus']==206
  html=(root/'brand-film'/f'{lang}.html').read_text()
  embedded=json.loads(html.split('<script type="application/ld+json">',1)[1].split('</script>',1)[0])
  assert embedded==x
  ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','v':'http://www.google.com/schemas/sitemap-video/1.1'}
  entries=ET.parse(root/'sitemap-video.xml').findall('s:url',ns)
  matches=[it for it in entries if it.findtext('s:loc',namespaces=ns)==e['watchPage']]
  assert len(matches)==1
  for xml,field in [('thumbnail_loc','thumbnailUrl'),('title','name'),('description','description'),('content_loc','contentUrl'),('publication_date','uploadDate')]: assert matches[0].findtext('v:video/v:'+xml,namespaces=ns)==x[field]
 else: assert x['uploadDate'] is None
 assert x['contentUrl'].startswith('https://media.runlu.ca/videos/2026/')
for name in ('index.html','about-runlu.html','watch/index.html','music/videos/index.html'):
 p=Page(root/name)
 entries=[a for t,a in p.tags if 'data-rbf-entry' in a]
 assert entries and all('hidden' in a and 'display:none' in a.get('style','') for a in entries)
 assert any(t=='script' and a.get('src','').split('?')[0] in ('/brand-film/entry.js','brand-film/entry.js') for t,a in p.tags)
assert ('approved:true' if published else 'approved:false') in (root/'brand-film/release.js').read_text()
assert ('runlu-brand-film' in (root/'sitemap-video.xml').read_text()) is published
assert ('https://runlu.ca/brand-film/' in (root/'sitemap.xml').read_text()) is published
if published:
 for e in manifest['editions'].values(): assert e['watchPage'] in (root/'sitemap.xml').read_text() and e['videoObjectCandidate']['contentUrl'] in (root/'brand-film/release.js').read_text()
assert not list((root/'brand-film').glob('*.mp4'))
assert '.candidate[hidden]{display:none!important}' in (root/'brand-film/film.css').read_text()
assert 'textContent=preview?strings[ui].preview:""' in (root/'brand-film/film.js').read_text()
if published:
 for name in ('index.html','zh.html','en.html'):
  assert 'release.js?v=rbf001a-public-20261229' in (root/'brand-film'/name).read_text()
 for name in ('index.html','about-runlu.html','watch/index.html','music/videos/index.html'):
  assert 'brand-film/release.js?v=rbf001a-public-20261229' in (root/name).read_text()
print('PASS: 3 pages, 5 languages, 2 decoded source-frame posters, all four gated links, correct release state, no autoplay/preload, verified metadata and no video binaries in repository')

# Pinned brand film: explicitly preserve first position in every relevant gallery.
home=(root/'index.html').read_text()
assert home.index('<a class="field-card" data-rbf-entry hidden style="display:none" href="brand-film/"') < home.index('<a class="field-card" href="documentaries/"')
watch=(root/'watch/index.html').read_text()
grid=watch.split('<div class="grid">',1)[1]
assert grid.startswith('<a class="card" data-rbf-entry hidden style="display:none" href="/brand-film/">')
assert 'href="/documentaries/"' in watch
gallery=(root/'documentaries/index.html').read_text()
assert gallery.index('class="card brand-featured"')<gallery.index('<article class="card">')
p=Page(root/'documentaries/index.html')
pinned=[a for t,a in p.tags if 'brand-featured' in a.get('class','').split()]
assert len(pinned)==1 and 'data-rbf-entry' in pinned[0] and 'hidden' in pinned[0] and 'display:none' in pinned[0]['style']
assert any(t=='a' and a.get('href')=='/brand-film/' for t,a in p.tags)
for source in ('/brand-film/entry.js','/brand-film/release.js'):
 assert any(t=='script' and a.get('src','').split('?')[0]==source for t,a in p.tags)
assert not any(t=='video' for t,a in p.tags)
print('PASS: pinned brand introduction on homepage, VIDEO and DOCS; existing shared gate, no duplicated media')
