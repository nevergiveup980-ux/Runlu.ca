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

# RM-003: owner-approved native media, five localized captions, and no
# inherited or fabricated site-publication date before verified deployment.
rm3=json.loads((ROOT/'docs/video-seo/rm-003-candidate.json').read_text())
assert rm3['id']=='RM-003' and rm3['publicationApproved'] is True
assert rm3['releaseState'] in ('public-approved-awaiting-provenance','published')
assert rm3['captureDate']=='2026-12-26'
rm3page=Page(ROOT/'moments/rm-003.html')
rm3video,=rm3page.of('video')
assert all(k in rm3video for k in ('controls','playsinline','muted'))
assert 'autoplay' not in rm3video and rm3video['preload']=='none'
assert rm3video['src']==rm3['mediaVerification']['url']
assert rm3['mediaVerification']['sha256']==rm3['publicEdition']['sha256']
assert rm3['mediaVerification']['bytes']==rm3['publicEdition']['bytes']
assert rm3['mediaVerification']['headStatus']==200 and rm3['mediaVerification']['httpRangeStatus']==206 and rm3['mediaVerification']['fullReadbackIdentical']
assert hashlib.sha256((ROOT/'moments/rm-003-poster.webp').read_bytes()).hexdigest()==rm3['poster']['sha256']
assert set(a['srclang'] for a in rm3page.of('track'))=={'en','zh-Hans','zh-Hant','fr','es'}
for track in rm3page.of('track'):
 assert (ROOT/'moments'/track['src'][2:]).read_text().count('-->')==4
assert any(a.get('href')=='./rm-003.html' for a in Page(ROOT/'moments/index.html').of('a'))
rm3schema=guard.Page();rm3schema.feed((ROOT/'moments/rm-003.html').read_text())
rm3objects=[v for b in rm3schema.blocks for v in guard.objects(json.loads(b))]
if rm3['releaseState']=='published':
 assert any(a.get('name')=='robots' and a.get('content')=='index,follow' for a in rm3page.of('meta'))
 proof3=rm3['firstPublicReleaseEvidence']
 assert guard.validate_date(rm3['uploadDate']) is None
 assert rm3['uploadDate']==proof3['verifiedFirstPublicationUtc']==rm3['videoObjectCandidate']['uploadDate']
 assert proof3['productionCommit'] and proof3['productionWorkflow'] and proof3['productionDeploymentId'] and proof3['deployJobId']
 assert rm3objects==[rm3['videoObjectCandidate']]
 assert rm3['canonical'] in (ROOT/'sitemap.xml').read_text()
 assert rm3['canonical'] in (ROOT/'sitemap-video.xml').read_text()
 assert 'href="/moments/rm-003.html"' in (ROOT/'watch/index.html').read_text()
else:
 assert rm3['uploadDate'] is None and rm3['firstPublicReleaseEvidence'] is None and rm3['videoObjectCandidate'] is None
 assert any(a.get('name')=='robots' and a.get('content')=='noindex,nofollow' for a in rm3page.of('meta'))
 assert not rm3objects
 assert rm3['canonical'] not in (ROOT/'sitemap.xml').read_text()
 assert rm3['canonical'] not in (ROOT/'sitemap-video.xml').read_text()
print('PASS: RM-003 owner-approved media, poster hash, captions and publication provenance')

# RM-004: approved native language links and compressed privacy-safe film.
from collections import Counter
rm4=json.loads((ROOT/'docs/video-seo/rm-004-candidate.json').read_text())
assert rm4['id']=='RM-004' and rm4['publicationApproved'] is True
p=Page(ROOT/'moments/rm-004.html'); v,=p.of('video'); source,=p.of('source')
assert all(a in v for a in ('controls','playsinline','muted')) and 'autoplay' not in v
assert v['preload']=='none' and source['type']=='video/mp4'
assert source['src']==rm4['mediaVerification']['url']
assert rm4['mediaVerification']['contentType']=='video/mp4' and rm4['mediaVerification']['httpRangeStatus']==206 and rm4['mediaVerification']['fullReadbackStatus']==200
assert rm4['mediaVerification']['sha256']==rm4['publicEdition']['sha256'] and rm4['mediaVerification']['bytes']==rm4['publicEdition']['bytes'] and rm4['mediaVerification']['fullReadbackIdentical']
assert rm4['mediaVerification']['contentRange']=='bytes 0-1023/'+str(rm4['publicEdition']['bytes'])
assert v['poster']=='./rm-004-gate.webp' and hashlib.sha256((ROOT/rm4['poster']['path']).read_bytes()).hexdigest()==rm4['poster']['sha256']
locales={'zh','zh-hant','en','fr','es'}
assert {a['href'][4:] for a in p.of('a') if a.get('href','').startswith('#lc-')}==locales
assert {a['id'][3:] for a in p.of('span') if a.get('id','').startswith('lc-')}==locales
counts=Counter(a['class'].split()[-1][4:] for a in p.of('span') if a.get('class','').startswith('rm-locale '))
assert set(counts)==locales and len(set(counts.values()))==1 and min(counts.values())>=17
assert any(a.get('src')=='./rm-004-language.js' for a in p.of('script'))
assert any(a.get('href')=='./' for a in p.of('a')) and any(a.get('href')=='./rm-004.html' for a in Page(ROOT/'moments/index.html').of('a'))
assert any(a.get('rel')=='canonical' and a.get('href')==rm4['canonical'] for a in p.of('link'))
assert len(p.of('img'))==3
for img in p.of('img')+[{'src':v['poster'],'alt':'gate','width':v['width'],'height':v['height']}]:
 assert img['alt'] and int(img['width'])>0 and int(img['height'])>0
 data=(ROOT/'moments'/img['src']).read_bytes(); assert data[:4]==b'RIFF' and data[8:12]==b'WEBP'
 i=12
 while i+8<=len(data):
  tag=data[i:i+4]; size=int.from_bytes(data[i+4:i+8],'little'); assert tag not in (b'EXIF',b'XMP ')
  i+=8+size+(size%2)
 assert i==len(data)
schema=guard.Page();schema.feed((ROOT/'moments/rm-004.html').read_text())
sections=[json.loads(block) for block in schema.blocks]
assert len(sections)==2 and sections[0]['@type']=='Article' and 'uploadDate' not in sections[0] and 'datePublished' not in sections[0]
assert rm4['releaseState']=='published'
proof4=rm4['firstPublicReleaseEvidence']
assert guard.validate_date(rm4['uploadDate']) is None
assert rm4['uploadDate']==proof4['verifiedFirstPublicationUtc']==rm4['videoObjectCandidate']['uploadDate']=='2026-12-27T11:57:42Z'
assert proof4['productionDeploymentId']==8880455747 and proof4['productionDeploymentStatusId']==25938806148
assert proof4['productionCommit']=='3f165ba07d07e9b751ab5ff1a6866501d063c490'
assert sections[1]==rm4['videoObjectCandidate'] and sections[1]['contentUrl']==source['src']
assert sections[1]['duration']=='PT17S' and rm4['publicEdition']['durationSeconds']==17
assert rm4['canonical'] in (ROOT/'sitemap.xml').read_text() and rm4['canonical'] in (ROOT/'sitemap-video.xml').read_text()
assert 'href="/moments/rm-004.html"' in (ROOT/'watch/index.html').read_text()
print('PASS: RM-004 real verified media, five native locales, privacy-safe photos and strict publication provenance')
