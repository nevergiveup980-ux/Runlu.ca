from html.parser import HTMLParser
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self,path):
        super().__init__()
        self.tags=[]
        self.feed(path.read_text())
    def handle_starttag(self,tag,attrs):
        self.tags.append((tag,dict(attrs)))

page=Page(ROOT/'music/anthems/index.html')
translated=[attrs for tag,attrs in page.tags if 'data-en' in attrs]
assert len(translated)>20
formal=ROOT/'music/anthems/index.html'
html=formal.read_text()
assert 'RUNLU Founding Anthems' in html and '润庐创立主题曲' in html
assert '<h3 lang="en">RISE FROM WITHIN</h3>' in html and '<h3 lang="zh-CN">由内而生</h3>' in html
assert not any(word in html for word in ['private-notice','data-pick','RA-PUB','local file','Release candidate'])
for attrs in translated:
    assert all(attrs.get('data-'+lang) for lang in ['en','zh','zh-hant','fr','es']),attrs
assert {attrs['value'] for tag,attrs in page.tags if tag=='option'}=={'en','zh','zh-Hant','fr','es'}
for tag,attrs in page.tags:
    if tag in ['video','audio']:
        assert attrs['preload']=='none' and 'controls' in attrs and 'hidden' in attrs
        assert not {'src','poster','autoplay'}&attrs.keys()
assert len([1 for t,a in page.tags if t=='video'])==2
assert len([1 for t,a in page.tags if t=='audio'])==2
assert any(t=='meta' and a.get('name')=='robots' and a.get('content')=='noindex, nofollow' for t,a in page.tags)
assert 'approved:false' in (ROOT/'music/anthems/release.js').read_text()
for filename in ['index.html','music/index.html','about-runlu.html']:
    links=[a for t,a in Page(ROOT/filename).tags if t=='a' and 'data-anthem-entry' in a]
    assert len(links)==1 and 'hidden' in links[0] and 'display:none' in links[0]['style']
    assert links[0]['href']=='music/anthems/'
    assert all(links[0].get('data-'+lang) for lang in ['en','zh','zh-hant','fr','es'])
    assert links[0]['data-en']=='RUNLU Founding Anthems'
assert 'anthems' not in (ROOT/'sitemap-video.xml').read_text().lower()
assert 'anthems' not in (ROOT/'sitemap.xml').read_text().lower()
candidate=json.loads((ROOT/'music/anthems/release-metadata.template.json').read_text())
assert candidate['indexingApproved'] is False
locales={'en','zh-CN','zh-Hant','fr','es'}
assert set(candidate['collection']['title'])==locales
assert set(candidate['collection']['description'])==locales
assert all(candidate['collection'][k] is None for k in ['canonicalUrl','openGraphImage'])
assert {e['formalTitle'] for e in candidate['editions']}=={'RISE FROM WITHIN','由内而生'}
for edition in candidate['editions']:
    assert set(edition['localizedDescription'])==locales
    assert all(edition[k] is None for k in ['watchUrl','contentUrl','audioUrl','thumbnailUrl','uploadDate'])
    assert edition['duration']=={'en':'PT4M50.304S','zh':'PT4M50.568S'}[edition['id']]
print(f'Candidate gate passed: {len(translated)} five-language elements, 4 source-free players, 3 hidden discovery links, no sitemap activation.')
