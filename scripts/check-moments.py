#!/usr/bin/env python3
"""RM-001 publication candidate validation; never infer first release time."""
from pathlib import Path
import hashlib,json,sys
from html.parser import HTMLParser
import xml.etree.ElementTree as ET
import importlib.util
spec=importlib.util.spec_from_file_location("video_date_guard",Path(__file__).with_name("check-video-upload-dates.py"))
guard=importlib.util.module_from_spec(spec);spec.loader.exec_module(guard)
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
 def __init__(self,path):
  super().__init__();self.tags=[];self.feed(path.read_text())
 def handle_starttag(self,tag,attrs): self.tags.append((tag,dict(attrs)))
 def of(self,tag): return [a for t,a in self.tags if t==tag]
m=json.loads((ROOT/'docs/video-seo/rm-001-candidate.json').read_text())
assert m['id']=='RM-001' and m['captureDate'] is None
assert set(m['localizedTitles'])=={'en','zh','zh-Hant','fr','es'}
assert m['source']['filename']=='IMG_5549.mp4'
poster=ROOT/m['poster']['path']
assert hashlib.sha256(poster.read_bytes()).hexdigest()==m['poster']['sha256']
assert poster.stat().st_size==m['poster']['bytes']
assert poster.read_bytes()[8:12]==b'WEBP'
pages=[ROOT/'moments/index.html',ROOT/'moments/rm-001.html']
for path in pages:
 p=Page(path)
 assert set(a['value'] for a in p.of('option'))=={'en','zh','zh-Hant','fr','es'}
 for tag,a in p.tags:
  if 'data-en' in a:
   assert all(a.get('data-'+l) for l in ('en','zh','zh-hant','fr','es')), (path,tag,a)
 assert any(a.get('src')=='./moments.js' for a in p.of('script'))
 assert any(a.get('href')=='./moments.css' for a in p.of('link'))
 assert any(a.get('name')=='robots' and a.get('content')=='noindex,nofollow' for a in p.of('meta'))
 # Candidate is deliberately non-indexable until actual release provenance.
 assert not any(a.get('type')=='application/ld+json' for a in p.of('script'))
 assert any(a.get('property')=='og:image' and a['content']==m['videoObjectCandidate']['thumbnailUrl'] for a in p.of('meta'))
film=Page(pages[1]); (v,)=film.of('video')
assert all(k in v for k in ('controls','playsinline'))
assert v.get('preload')=='none' and v.get('poster')=='./rm-001-poster.webp'
assert 'autoplay' not in v
if m['releaseState']=='private-review':
 assert 'src' not in v and m['publicationApproved'] is False
elif m['releaseState']=='public-approved-awaiting-provenance':
 assert v.get('src')==m['videoObjectCandidate']['contentUrl'] and m['publicationApproved'] is True
 assert m['mediaVerification']['sha256']==m['source']['sha256']
 assert m['mediaVerification']['bytes']==m['source']['bytes']
 assert m['mediaVerification']['httpRangeStatus']==206
else: raise AssertionError('unknown release state')
assert not Page(pages[0]).of('video')
assert any(a.get('href')=='./rm-001.html' for a in Page(pages[0]).of('a'))
assert any(a.get('href')=='./' for a in film.of('a'))
assert m['uploadDate'] is None and m['firstPublicReleaseEvidence'] is None
assert m['videoObjectCandidate']['uploadDate'] is None
assert guard.validate_date(m['videoObjectCandidate']['uploadDate']) is not None
for s in ['sitemap.xml','sitemap-video.xml']:
 assert 'runlu.ca/moments/' not in (ROOT/s).read_text()
assert 'href="moments/"' in (ROOT/'index.html').read_text()
assert 'href="/moments/"' in (ROOT/'watch/index.html').read_text()
assert not list((ROOT/'moments').glob('*.mp4'))
assert all(v is None for v in m['distribution'].values())
print('PASS: five-language candidate, original poster hash, publication gate, native controls, SEO guard rejects unset date, legacy sitemaps unchanged, no video committed.')
