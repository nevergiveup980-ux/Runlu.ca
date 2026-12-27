#!/usr/bin/env python3
"""Verify published MV pages and explicit source-preserving dual-stream release."""
import json,re
from pathlib import Path
from html.parser import HTMLParser
from datetime import datetime,timezone
from xml.etree import ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
 def __init__(self,p):super().__init__();self.raw=(ROOT/p).read_text();self.tags=[];self.feed(self.raw)
 def handle_starttag(self,t,a):self.tags.append((t,dict(a)))
 def of(self,t):return [a for tag,a in self.tags if t==tag]
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','v':'http://www.google.com/schemas/sitemap-video/1.1'}
regular={x.text for x in ET.parse(ROOT/'sitemap.xml').findall('s:url/s:loc',ns)}
videos={e.findtext('s:loc',namespaces=ns):e for e in ET.parse(ROOT/'sitemap-video.xml').findall('s:url',ns)}
watch=Page('watch/index.html')
all_releases=[]
for folder in ['music/anthems','music/christmas']:
 file=ROOT/folder/'release-public.json'
 if not file.exists():continue
 m=json.loads(file.read_text()); assert m['state']=='published_media_verified'
 assert set(m['editions'])==({'en','zh'} if 'anthems' in folder else {'cn','en'})
 collection=Page(folder+'/index.html');assert 'https://runlu.ca/'+folder+'/' in regular
 assert 'noindex' not in ''.join(a.get('content','') for a in collection.of('meta') if a.get('name')=='robots')
 for k,r in m['editions'].items():
  x=r['metadata'];path=r['watchPath'] if 'watchPath' in r else f'/watch/runlu-founding-anthem-{k}.html'
  if 'christmas' in folder:assert path==f'/music/christmas/rcx-{k}-001.html'
  assert r['video']==x['contentUrl'] and r['poster']==x['thumbnailUrl'][0]
  for kind,ext,ending in [('video','mp4','visual'),('audio','mp3','original'),('poster','jpg','poster')]:
   assert re.fullmatch(r'https://media\.runlu\.ca/videos/2026/(ra-anthem-(cn|en)-final-v3-|rcx-(cn|en)-001-final-)'+ending+r'\.'+ext,r[kind])
  assert datetime.fromisoformat(x['uploadDate'].replace('Z','+00:00'))<=datetime.now(timezone.utc)
  assert x['uploadDate'].endswith('Z') and x['duration'].startswith('PT')
  page=Page(path[1:]); url='https://runlu.ca'+path
  assert url in regular and url in videos
  assert any(a.get('rel')=='canonical' and a.get('href')==url for a in page.of('link'))
  assert any(a.get('property')=='og:image' and a.get('content')==r['poster'] for a in page.of('meta'))
  assert any(a.get('href')==path for a in watch.of('a'))
  assert all('autoplay' not in a and 'src' not in a for a in page.of('video')+page.of('audio'))
  assert all(a.get('preload')=='none' for a in page.of('video')+page.of('audio'))
  assert any(a.get('src')=='/music/mv-sync.js' for a in page.of('script'))
  assert {a['value'] for a in page.of('option')}=={'en','zh','zh-Hant','fr','es'}
  ld=json.loads(page.raw.split('<script type="application/ld+json">',1)[1].split('</script>',1)[0]);assert ld==x
  n=videos[url].find('v:video',ns)
  for tag,val in [('thumbnail_loc',r['poster']),('content_loc',r['video']),('publication_date',x['uploadDate']),('title',x['name']),('description',x['description'])]:assert n.findtext('v:'+tag,namespaces=ns)==val
  all_releases.append(r);print('PASS',path,'original audio, video metadata, sitemap, five languages, no autoplay')
 assert 'sync' in (ROOT/folder/('release.js' if 'anthems' in folder else 'christmas.mjs')).read_text()
 if 'christmas' in folder:
  home=Page('index.html')
  assert any('data-rcx-entry-container' in a and 'hidden' in a for a in home.of('li'))
  for filename in ('index.html','music/index.html'):
   page=Page(filename)
   links=[a for a in page.of('a') if 'data-rcx-entry' in a]
   assert len(links)==1 and links[0]['href']=='music/christmas/' and 'hidden' in links[0]
   assert all(links[0].get('data-'+l) for l in ('en','zh','zh-hant','fr','es'))
  assert 'if(wrapper)wrapper.hidden=false' in (ROOT/folder/'christmas.mjs').read_text()
for k in ['video','audio','poster']:assert len({r[k] for r in all_releases})==len(all_releases)
assert all_releases
