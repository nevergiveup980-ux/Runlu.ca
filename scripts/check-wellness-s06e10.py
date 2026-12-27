"""Regression checks for the S06 E10 five-language release and its index."""
from pathlib import Path
from html.parser import HTMLParser
from collections import Counter
from hashlib import sha256
import re
import xml.etree.ElementTree as ET

ROOT=Path('.')
ORIGIN='https://runlu.ca/'
ROUTES={'zh-Hans':'wellness-season-06-10.html','zh-Hant':'wellness-season-06-10-zh-hant.html','en':'wellness-season-06-10-en.html','fr':'wellness-season-06-10-fr.html','es':'wellness-season-06-10-es.html'}
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.lang=None; self.canonical=[]; self.alts={}; self.alt_count=0; self.garden=[]; self.ids=[]; self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='html': self.lang=a.get('lang')
        if tag=='link' and a.get('rel')=='canonical': self.canonical.append(a.get('href'))
        if tag=='link' and a.get('rel')=='alternate': self.alts[a.get('hreflang')]=a.get('href'); self.alt_count+=1
        if tag=='input' and 'data-garden' in a: self.garden.append(a['data-garden'])
        if 'id' in a: self.ids.append(a['id'])
        if tag=='a' and 'href' in a: self.links.append(a['href'])

expected_alts={k:ORIGIN+v for k,v in ROUTES.items()}
for lang,path in ROUTES.items():
    html=(ROOT/path).read_text(encoding='utf-8'); p=Page(); p.feed(html)
    assert p.lang==lang,(path,p.lang)
    assert p.canonical==[ORIGIN+path],path
    assert p.alt_count==5 and p.alts==expected_alts,path
    assert p.garden==list('012345') and 'runlu.learning-garden.v1' in html,path
    assert 'data-runlu-language-select hidden' in html and 'fallback.hidden=true;label.hidden=false;select.hidden=false;' in html, f'Duplicate language UI or progressive fallback missing: {path}'
    assert all(p.ids.count(i)==1 for i in ('learning-garden','garden-count','garden-week','garden-flowers','garden-error')),path
    assert len(set(u for u in p.links if u.startswith('https://www.nia.nih.gov/health/')))==5,path

sitemap=ET.parse(ROOT/'sitemap.xml')
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
locs=Counter(n.text for n in sitemap.findall('s:url/s:loc',ns))
for path in ['wellness.html',*ROUTES.values()]:
    assert locs[ORIGIN+path]==1,f'Sitemap must contain exactly one canonical for {path}'
overview=(ROOT/'wellness.html').read_text(encoding='utf-8'); p=Page();p.feed(overview)
for path in ROUTES.values(): assert path in p.links,f'Missing overview link: {path}'
for i in range(1,7): assert p.ids.count('season-group-0'+str(i))==1
assert 'section.hero::before{background-image:none}' in overview,'Wellness forest illustration must not request missing shared hero background'
index_fingerprint=sha256((ROOT/'wellness-auto-index.js').read_bytes()).hexdigest()[:12]
assert f'src="wellness-auto-index.js?v={index_fingerprint}"' in overview, 'Version the Wellness index URL using its current content fingerprint to prevent stale CDN/browser assets'
# The stable section IDs establish completeness; the JS fallback is tested separately in real browser QA.
assert p.ids.count('season-six-lecture-ten')==1
print('S06E10: 5 reciprocal locales, garden keys, 5 NIA references each, 6 canonical sitemap entries, overview links and existing forest background verified.')
