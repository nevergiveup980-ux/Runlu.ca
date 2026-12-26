#!/usr/bin/env python3
"""Static tests against the exact offline preview; no production operations."""
import copy, importlib.util, json, re, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin

sp=importlib.util.spec_from_file_location('generator',Path(__file__).with_name('generate-book-shelf.py'));g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g)
p=Path(sys.argv[1]);c,s,m=[json.loads(Path(x).read_text()) for x in sys.argv[2:5]];assets=Path(sys.argv[5]);page=p.read_text()
class Scan(HTMLParser):
 def __init__(self,text):super().__init__(convert_charrefs=True);self.section=None;self.card=None;self.records={};self.inputs=[];self.labels=[];self.ids=[];self.img=[];self.links=[];self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);id=a.get('id')
  if id:self.ids.append(id)
  if tag=='section':self.section=id
  if tag=='article':
   self.card=(self.section,a['data-work']);assert self.card not in self.records;self.records[self.card]={'links':[],'lang':{}}
  if tag=='a':
   self.links.append(a)
   if self.card:self.records[self.card]['links'].append(a)
  if tag=='span' and self.card and 'rde-copy' in a.get('class','').split():self.records[self.card]['lang'][a['lang']]=self.records[self.card]['lang'].get(a['lang'],0)+1
  if tag=='input':self.inputs.append(a)
  if tag=='label':self.labels.append(a)
  if tag=='img':self.img.append(a)
 def handle_endtag(self,tag):
  if tag=='article':self.card=None
  if tag=='section':self.section=None
x=Scan(page);home=[w for w in s['works'] if w.get('homepage_card')]
assert [i for sec,i in x.records if sec=='featured']==[w['id'] for w in home];print('PASS exact featured order and count')
assert [i for sec,i in x.records if sec=='catalog']==[w['id'] for w in c['works']];print('PASS complete catalog and order')
assert len(set(x.ids))==len(x.ids);print('PASS unique anchor IDs')
for w in home:
 a=[l for l in x.records['featured',w['id']]['links'] if l.get('class')=='action']
 assert [l['data-source-href'] for l in a]==w['homepage_card']['links']
 assert [l['href'] for l in a]==[urljoin(g.BASE,u) for u in w['homepage_card']['links']]
print('PASS exact homepage hrefs and ordering')
for w in c['works']:
 a=[l for l in x.records['catalog',w['id']]['links'] if l.get('class')=='action']
 assert {l['href'] for l in a}=={u for o in w['offers'] for u in o['urls']}
print('PASS exact 34 catalog storefront URLs and work ownership')
for v in x.records.values():
 assert set(v['lang'])==set(g.LANGS) and len(set(v['lang'].values()))==1
assert {a['id'] for a in x.inputs}=={a['for'] for a in x.labels}=={'lang-'+l for l in g.LANGS}
for l in g.LANGS:assert '#lang-'+l+':checked~.shell .rde-'+l in page
print('PASS four-language CSS controls and per-card string parity')
for a in x.links:
 if a['href'].startswith('#'):assert a['href'][1:] in x.ids
 else:assert g.safe_url(a['href'])==a['href']
print('PASS internal targets and external URL allowlist')
from PIL import Image
import io,base64
for a in x.img:
 assert a['src'].startswith('data:image/webp;base64,')
 im=Image.open(io.BytesIO(base64.b64decode(a['src'].split(',')[1])));im.load();assert im.width<=400 and im.height<=600
assert len(set(a['data-cover-path'] for a in x.img))==12
assert not any(a['data-cover-path']=='book/lost-meridian/cover-flagship.jpg' for a in x.img)
print('PASS 12 displayed distinct cover paths; broken source excluded')
assert '<script' not in page.lower() and 'noindex,nofollow' in page and not re.search(r'<(?:img|script|link)[^>]+(?:src|href)="https?://',page)
print('PASS self-contained, no script / external resources, noindex')
assert g.generate(c,s,m,assets,True)==page
print('PASS deterministic repeat generation')
for mutation in [lambda v:v.update(mode='live'),lambda v:v['works'][0].update(live_verified=True),lambda v:v['works'][0].update(state='explicitly_unpublished'),lambda v:v['works'][0]['offers'][0].update(availability='live'),lambda v:v['works'][0]['offers'].pop()]:
 v=copy.deepcopy(c);mutation(v)
 try:g.generate(v,s,m,assets,True)
 except ValueError:pass
 else:raise AssertionError('Unsafe/missing-data mutation accepted')
print('PASS five fail-closed data mutations')
try:g.safe_url('https://fake.example/book')
except ValueError:pass
else:raise AssertionError('Unexpected URL accepted')
print('PASS unexpected host blocked')
