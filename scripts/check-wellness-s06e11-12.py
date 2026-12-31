"""S06E11–12 release regression: static readable pages and reciprocal routes."""
from pathlib import Path
from html.parser import HTMLParser
from collections import Counter
import xml.etree.ElementTree as ET
import re
ORIGIN='https://runlu.ca/'
SUFFIX={'zh-Hans':'','zh-Hant':'-zh-hant','en':'-en','fr':'-fr','es':'-es'}
def route(lang,n):return f'wellness-season-06-{n}{SUFFIX[lang]}.html'
class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.lang=None;self.canonical=[];self.alts={};self.alt_count=0;self.links=[];self.ids=[];self.panels=[];self.headings=0;self.paragraphs=0
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='html':self.lang=a.get('lang')
        if tag=='link' and a.get('rel')=='canonical':self.canonical.append(a.get('href'))
        if tag=='link' and a.get('rel')=='alternate':self.alts[a.get('hreflang')]=a.get('href');self.alt_count+=1
        if tag=='a' and 'href' in a:self.links.append(a['href'])
        if 'id' in a:self.ids.append(a['id'])
        if 'data-panel' in a:self.panels.append(a['data-panel'])
        if tag=='h2':self.headings+=1
        if tag=='p':self.paragraphs+=1
index=Path('wellness.html').read_text(encoding='utf-8');p=Page();p.feed(index)
for i in range(1,7):assert p.ids.count(f'season-group-{i:02}')==1
assert p.ids.count('season-six-lecture-eleven')==p.ids.count('season-six-lecture-twelve')==1
assert '已发布72讲，共288个四语版本，另有3个繁体中文版本' in index
assert '连载中 · 10/12讲' not in index
sitemap=ET.parse('sitemap.xml')
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
locs=Counter(n.text for n in sitemap.findall('s:url/s:loc',ns))
for n in (11,12):
    expected={l:ORIGIN+route(l,n) for l in SUFFIX}
    for l in SUFFIX:
        path=route(l,n);src=Path(path).read_text(encoding='utf-8')
        static=re.sub(r'<script>.*?</script>','',src,flags=re.S)
        a=Page();a.feed(static)
        assert a.lang==l and a.canonical==[ORIGIN+path] and a.alts==expected and a.alt_count==5,path
        assert a.panels==[f'{l}-{n}'] and a.headings>=8 and a.paragraphs>=9,path
        assert all(route(k,n) in a.links for k in SUFFIX),path
        assert route(l,23-n) in a.links and 'wellness.html' in a.links,path
        assert 'class="poem"' in static and 'runlu-s6-11-12-preview-v1' in src,path
        assert 'main:not(:has' not in static and 'noindex' not in static,path
        assert locs[ORIGIN+path]==1 and path in p.links,path
print('S06E11–12: 10 static five-language pages, canonical and alternate routes, garden and compass, sitemap and index verified.')
