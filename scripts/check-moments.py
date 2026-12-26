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
 assert any(a.get('name')=='robots' and a.get('content')==('index,follow' if m['releaseState']=='published' else 'noindex,nofollow') for a in p.of('meta'))
 schema=guard.Page();schema.feed(path.read_text())
 objects=[v for block in schema.blocks for v in guard.objects(json.loads(block))]
 if m['releaseState']=='published' and path.name=='rm-001.html':
  assert objects==[m['videoObjectCandidate']]
 else: assert not objects
 assert any(a.get('property')=='og:image' and a['content']==m['videoObjectCandidate']['thumbnailUrl'] for a in p.of('meta'))
film=Page(pages[1]); (v,)=film.of('video')
assert all(k in v for k in ('controls','playsinline'))
assert v.get('preload')=='none' and v.get('poster')=='./rm-001-poster.webp'
assert 'autoplay' not in v
if m['releaseState']=='private-review':
 assert 'src' not in v and m['publicationApproved'] is False
elif m['releaseState'] in ('public-approved-awaiting-provenance','published'):
 assert v.get('src')==m['videoObjectCandidate']['contentUrl'] and m['publicationApproved'] is True
 assert m['mediaVerification']['sha256']==m['source']['sha256']
 assert m['mediaVerification']['bytes']==m['source']['bytes']
 assert m['mediaVerification']['httpRangeStatus']==206
else: raise AssertionError('unknown release state')
assert not Page(pages[0]).of('video')
assert any(a.get('href')=='./rm-001.html' for a in Page(pages[0]).of('a'))
assert any(a.get('href')=='./' for a in film.of('a'))
if m['releaseState']=='published':
 date=m['uploadDate'];proof=m['firstPublicReleaseEvidence']
 assert guard.validate_date(date) is None
 assert date==proof['verifiedFirstPublicationUtc']==m['videoObjectCandidate']['uploadDate']
 assert proof['productionCommit'] and proof['productionWorkflow'] and proof['deployJobId']
 assert proof['publicationScope']=='First formal RUNLU website release of this exact video edition; raw object placement is not publication.'
 ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','v':'http://www.google.com/schemas/sitemap-video/1.1'}
 regular={e.text for e in ET.parse(ROOT/'sitemap.xml').findall('s:url/s:loc',ns)}
 assert {m['canonical'],'https://runlu.ca/moments/'}<=regular
 entries=ET.parse(ROOT/'sitemap-video.xml').findall('s:url',ns)
 match=[e for e in entries if e.findtext('s:loc',namespaces=ns)==m['canonical']]
 assert len(match)==1
 video=match[0].find('v:video',ns)
 for tag,key in [('thumbnail_loc','thumbnailUrl'),('title','name'),('description','description'),('content_loc','contentUrl'),('publication_date','uploadDate')]:
  assert video.findtext('v:'+tag,namespaces=ns)==m['videoObjectCandidate'][key]
 assert 'href="/moments/rm-001.html"' in (ROOT/'watch/index.html').read_text()
else:
 assert m['uploadDate'] is None and m['firstPublicReleaseEvidence'] is None
 assert m['videoObjectCandidate']['uploadDate'] is None
 assert guard.validate_date(m['videoObjectCandidate']['uploadDate']) is not None
 for s in ['sitemap.xml','sitemap-video.xml']: assert 'runlu.ca/moments/' not in (ROOT/s).read_text()
assert 'href="moments/"' in (ROOT/'index.html').read_text()
assert 'href="/moments/"' in (ROOT/'watch/index.html').read_text()
assert not list((ROOT/'moments').glob('*.mp4'))
assert all(v is None for v in m['distribution'].values())
print('PASS: five-language candidate, original poster hash, publication gate, native controls, strict date provenance and sitemap gating, no video committed.')

# RM-002 is a distinct review candidate; do not infer media availability or publication.
m2=json.loads((ROOT/'docs/video-seo/rm-002-candidate.json').read_text())
assert m2['id']=='RM-002' and m2['releaseState']=='review-awaiting-media'
assert m2['captureDate'] is None and m2['capturePeriodOwnerProvided']=='Before Christmas 2025'
assert m2['uploadDate'] is None and m2['firstPublicReleaseEvidence'] is None and m2['mediaVerification'] is None
assert m2['temperatureEvidence']['actualMeasurement'] is None
poster2=ROOT/m2['poster']['path']
assert hashlib.sha256(poster2.read_bytes()).hexdigest()==m2['poster']['sha256']
assert poster2.stat().st_size==m2['poster']['bytes']
p2=Page(ROOT/'moments/rm-002.html')
assert set(a['value'] for a in p2.of('option'))=={'en','zh','zh-Hant','fr','es'}
for path in [ROOT/'moments/index.html',ROOT/'moments/rm-002.html']:
 for tag,a in Page(path).tags:
  if 'data-en' in a:
   assert all(a.get('data-'+l) for l in ('en','zh','zh-hant','fr','es')), (path,tag,a)
(v2,)=p2.of('video')
assert all(k in v2 for k in ('controls','playsinline'))
assert v2.get('poster')=='./rm-002-poster.webp' and v2.get('preload')=='none'
assert 'src' not in v2 and 'autoplay' not in v2
assert any(a.get('name')=='robots' and a.get('content')=='noindex,nofollow' for a in p2.of('meta'))
assert any(a.get('href')=='./rm-002.html' for a in Page(ROOT/'moments/index.html').of('a'))
for sitemap in ['sitemap.xml','sitemap-video.xml']:
 assert m2['canonical'] not in (ROOT/sitemap).read_text()
schema2=guard.Page();schema2.feed((ROOT/'moments/rm-002.html').read_text())
assert not [v for block in schema2.blocks for v in guard.objects(json.loads(block))]
print('PASS: RM-002 review candidate, five locales, exact poster, no media or publication claims before verification.')
