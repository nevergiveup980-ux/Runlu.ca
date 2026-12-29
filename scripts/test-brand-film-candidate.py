#!/usr/bin/env python3
from pathlib import Path
from html.parser import HTMLParser
import json,re
from PIL import Image
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'docs/brand-film/RBF-001A-candidate.json').read_text())
assert manifest['approved'] is False
assert manifest['releaseState']=='candidate'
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
 assert any(a.get('name')=='robots' and 'noindex' in a.get('content','') for t,a in p.tags)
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
 assert x['@type']=='VideoObject' and x['uploadDate'] is None
 assert x['contentUrl'].startswith('https://media.runlu.ca/videos/2026/')
for name in ('index.html','about-runlu.html','watch/index.html','music/videos/index.html'):
 p=Page(root/name)
 entries=[a for t,a in p.tags if 'data-rbf-entry' in a]
 assert entries and all('hidden' in a and 'display:none' in a.get('style','') for a in entries)
 assert any(t=='script' and a.get('src') in ('/brand-film/entry.js','brand-film/entry.js') for t,a in p.tags)
assert 'approved:false' in (root/'brand-film/release.js').read_text()
assert 'runlu-brand-film' not in (root/'sitemap-video.xml').read_text()
assert 'https://runlu.ca/brand-film/' not in (root/'sitemap.xml').read_text()
assert not list((root/'brand-film').glob('*.mp4'))
print('PASS: 3 candidate pages, 5 languages, 2 extracted source-frame posters (decoded), all four gated links, no autoplay/preload, no invalid indexing or media in repository')
