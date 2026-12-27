#!/usr/bin/env python3
"""Validate the unpublished Founding Anthems collection and two watch candidates."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
if (ROOT/'music/anthems/release-public.json').exists():
    import subprocess,sys
    sys.exit(subprocess.call([sys.executable,str(ROOT/'scripts/check-mv-release.py')]))
class Page(HTMLParser):
    def __init__(self,path):
        super().__init__()
        self.path=path
        self.html=path.read_text(encoding='utf-8')
        self.tags=[]
        self.feed(self.html)
    def handle_starttag(self,tag,attrs):
        self.tags.append((tag,dict(attrs)))
    def of(self,tag):
        return [a for t,a in self.tags if t==tag]

locales={'en','zh-CN','zh-Hant','fr','es'}
candidate=json.loads((ROOT/'music/anthems/release-metadata.template.json').read_text(encoding='utf-8'))
assert candidate['indexingApproved'] is False
assert candidate['status']=='candidate_not_published'
assert set(candidate['collection']['title'])==locales
assert set(candidate['collection']['description'])==locales
assert candidate['collection']['path']=='/music/anthems/'
assert set(candidate['collection']['provenanceDisclosure'])==locales
assert all(candidate['collection'][k] is None for k in ['canonicalUrl','openGraphImage'])
editions={e['id']:e for e in candidate['editions']}
assert set(editions)=={'en','zh'}
assert {e['formalTitle'] for e in editions.values()}=={'RISE FROM WITHIN','由内而生'}
watch_paths=[]
for id,edition in editions.items():
    assert set(edition['localizedDescription'])==locales
    assert all(edition[k] is None for k in ['watchUrl','contentUrl','audioUrl','thumbnailUrl','uploadDate'])
    assert edition['duration']=={'en':'PT4M50.304S','zh':'PT4M50.568S'}[id]
    assert edition['inLanguage']=={'en':'en','zh':'zh-CN'}[id]
    assert edition['watchPath']==f'/watch/runlu-founding-anthem-{id}.html'
    assert edition['schemaType']=='VideoObject' and edition['audioRequired'] is False
    watch_paths.append(edition['watchPath'])

pages=[Page(ROOT/'music/anthems/index.html')]
pages.extend(Page(ROOT/path.lstrip('/')) for path in watch_paths)
formal=pages[0].html
assert 'RUNLU Founding Anthems' in formal and '润庐创立主题曲' in formal
assert '<h3 lang="en">RISE FROM WITHIN</h3>' in formal and '<h3 lang="zh-CN">由内而生</h3>' in formal
translated_count=0
for i,page in enumerate(pages):
    html=page.html
    assert not any(word in html for word in ['private-notice','data-pick','RA-PUB','local file','Release candidate','application/ld+json','media.runlu.ca','RUNLU-MUSIC-PRIVATE'])
    translated=[attrs for tag,attrs in page.tags if 'data-en' in attrs]
    assert len(translated)>10
    translated_count+=len(translated)
    disclosure=[a for a in page.of('p') if a.get('class')=='provenance-disclosure']
    assert len(disclosure)==1
    for loc,key in [('en','en'),('zh','zh-CN'),('zh-hant','zh-Hant'),('fr','fr'),('es','es')]:
        assert disclosure[0]['data-'+loc]==candidate['collection']['provenanceDisclosure'][key]
    for attrs in translated:
        assert all(attrs.get('data-'+lang) for lang in ['en','zh','zh-hant','fr','es']),attrs
    assert {attrs['value'] for attrs in page.of('option')}=={'en','zh','zh-Hant','fr','es'}
    assert any('data-runlu-language-select' in a for a in page.of('select'))
    assert all(any(a.get('src','').endswith(name) for a in page.of('script')) for name in ['runlu-language.js','release.js','release-gate.js','anthems.js'])
    for tag in ['video','audio']:
        assert len(page.of(tag))==(2 if i==0 else 1)
        for attrs in page.of(tag):
            assert attrs['preload']=='none' and 'controls' in attrs and 'hidden' in attrs
            assert not {'src','poster','autoplay'}&attrs.keys()
    assert all('playsinline' in attrs for attrs in page.of('video'))
    assert any(a.get('name')=='robots' and a.get('content')=='noindex, nofollow' for a in page.of('meta'))
    assert not any(a.get('rel')=='canonical' for a in page.of('link'))
    for a in page.of('a'):
        href=a.get('href')
        assert href and not urlsplit(href).scheme
        assert (page.path.parent / href).resolve().exists(),(page.path,href)
        if 'data-watch-link' in a:
            assert 'hidden' in a
    ids=[a['data-edition'] for a in page.of('article') if 'data-edition' in a]
    if i==0:
        assert set(ids)=={'en','zh'} and len(ids)==2
        assert len([a for a in page.of('a') if 'data-watch-link' in a])==2
    else:
        id=['en','zh'][i-1]
        assert ids==[id]
        assert f'<h1 lang="{editions[id]["inLanguage"]}">{editions[id]["formalTitle"]}</h1>' in html
        assert any(a['href']=='../music/anthems/' for a in page.of('a'))
        assert any(a.get('href')==f'runlu-founding-anthem-{"zh" if id=="en" else "en"}.html' and 'data-watch-link' in a for a in page.of('a'))
assert (ROOT/'music/anthems/release.js').read_text().count('approved:false')==1
assert 'approved:true' not in (ROOT/'music/anthems/release.js').read_text()
assert 'media.runlu.ca' not in (ROOT/'music/anthems/release.js').read_text()
for filename in ['index.html','music/index.html','about-runlu.html']:
    page=Page(ROOT/filename)
    links=[a for a in page.of('a') if 'data-anthem-entry' in a]
    assert len(links)==1 and 'hidden' in links[0] and 'display:none' in links[0]['style']
    assert links[0]['href']=='music/anthems/'
    assert all(links[0].get('data-'+lang) for lang in ['en','zh','zh-hant','fr','es'])
    assert links[0]['data-en']=='RUNLU Founding Anthems'
    assert all(any(a.get('src')=='music/anthems/'+script for a in page.of('script')) for script in ['release.js','release-gate.js','entry.js'])
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
for file in ['sitemap.xml','sitemap-video.xml']:
    urls=[e.text for e in ET.parse(ROOT/file).findall('s:url/s:loc',ns)]
    assert all('/music/anthems' not in url and '/watch/runlu-founding-anthem-' not in url for url in urls)
print(f'Candidate gate passed: {translated_count} five-language elements, 8 source-free players, 2 independent noindex watch pages, 3 hidden discovery links, no sitemap activation.')
