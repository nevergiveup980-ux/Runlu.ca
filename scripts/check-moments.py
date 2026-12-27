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

# RM-004 is an independent photo story. It does not claim video publication.
photo=ROOT/'moments/rm-004.html'
p=Page(photo); scoped=[a for tag,a in p.tags if 'data-en' in a]
assert set(a['value'] for a in p.of('option'))=={'en','zh','zh-Hant','fr','es'}
assert len(scoped)>=20 and all(all(a.get('data-'+l) for l in ('en','zh','zh-hant','fr','es')) for a in scoped)
assert any(a.get('src')=='./moments.js' for a in p.of('script'))
assert any(a.get('href')=='./moments.css' for a in p.of('link'))
assert any(a.get('href')=='https://runlu.ca/moments/rm-004.html' and a.get('rel')=='canonical' for a in p.of('link'))
assert any(a.get('href')=='./' for a in p.of('a'))
assert any(a.get('href')=='./rm-004.html' for a in Page(ROOT/'moments/index.html').of('a'))
assert not p.of('video')
schema=guard.Page(); schema.feed(photo.read_text())
sections=[json.loads(block) for block in schema.blocks]
assert len(sections)==1 and sections[0]['@type']=='Article'
assert 'uploadDate' not in sections[0] and 'datePublished' not in sections[0]
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
locs=[e.text for e in ET.parse(ROOT/'sitemap.xml').findall('s:url/s:loc',ns)]
assert locs.count('https://runlu.ca/moments/rm-004.html')==1
assert 'rm-004.html' not in (ROOT/'sitemap-video.xml').read_text()
assert len(p.of('img'))==4
for a in p.of('img'):
 assert a.get('alt') and int(a['width'])>0 and int(a['height'])>0
 data=(photo.parent/a['src']).read_bytes()
 assert data[:4]==b'RIFF' and data[8:12]==b'WEBP'
 i=12
 while i+8<=len(data):
  tag=data[i:i+4]; size=int.from_bytes(data[i+4:i+8],'little')
  assert tag not in (b'EXIF',b'XMP '), 'Photo contains identifying metadata'
  i+=8+size+(size%2)
 assert i==len(data)
print('PASS: RM-004 article-only five-language layout, source images without EXIF/XMP, sitemap and no unverified video metadata.')
