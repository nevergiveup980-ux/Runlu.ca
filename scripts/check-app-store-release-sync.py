"""Regression gate for verified public release snapshot. Do not infer availability from Apple Review approval."""
from pathlib import Path
from html.parser import HTMLParser
import re, json, xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
APP={'cycle':('6852779167','4.99'),'wardrobe':('6852233070','4.99'),'heritage':('6851498477','1.99')}
PENDING=['6852471562','6853133910','6826695667']
FILES=['digital.html','runlu-products.html','play/index.html','heritage-games/index.html','runlu-ledger.html','runlu-invest.html','external-references.html']
count=0
def ck(x,m):
 global count
 assert x,m
 count+=1
class Parser(HTMLParser):
 def __init__(self): super().__init__();self.ids=[];self.href=[];self.localized=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if a.get('id'):self.ids.append(a['id'])
  if tag=='a' and a.get('href'):self.href.append(a['href'])
  if 'data-en' in a:self.localized.append(a)
def doc(file):
 s=(ROOT/file).read_text()
 p=Parser();p.feed(s)
 return s,p
digital,dp=doc('digital.html')
registry,rp=doc('runlu-products.html')
external,ep=doc('external-references.html')
for name,(appid,price) in APP.items():
 url=f'https://apps.apple.com/ca/app/runlu-{name}/id{appid}'
 ck(dp.ids.count('runlu-'+name)==1,name+' unique card')
 card=re.search(r'<article class="app-release-card" id="runlu-'+name+r'">([\s\S]*?)</article>',digital)
 ck(card is not None,name+' card')
 p=Parser();p.feed(card.group(1))
 ck(url in p.href,name+' store')
 ck('CA$'+price in card.group(1),name+' Canadian price')
 for path in [f'support/{name}/',f'privacy/{name}/']:
  ck(path in p.href and (ROOT/path/'index.html').exists(),name+' '+path)
 for item in p.localized:
  ck(all(item.get('data-'+l) for l in ['en','zh','fr','es']),name+' locale')
 ck(url in rp.href and 'digital.html#runlu-'+name in rp.href,name+' registry')
 ck(url in ep.href and 'digital.html#runlu-'+name in ep.href,name+' external reference')
 for path in FILES:
  for pending in PENDING:
   ck(not any(pending in x for x in doc(path)[1].href if 'apps.apple.com' in x),f'Unverified store link {pending}: {path}')
ck('https://apps.apple.com/ca/app/runlu-ledger/id6809262309' in doc('runlu-ledger.html')[1].href,'Ledger current listing')
ck('https://apps.apple.com/ca/app/runlu-invest/id6824069946' in doc('runlu-invest.html')[1].href,'Invest current listing')
ck('Store link pending' not in digital and 'availability is being verified' not in doc('runlu-invest.html')[0],'Obsolete Invest status')
play,pp=doc('play/index.html')
heritage,hp=doc('heritage-games/index.html')
u='https://apps.apple.com/ca/app/runlu-heritage/id6851498477'
ck(u in pp.href and '../heritage-games/' in pp.href,'Play native and web entries')
ck(u in hp.href and {'block.html','herd.html','gomoku/'}.issubset(hp.href),'Heritage native and all free web games')
ck('gouji/' in pp.href and 'iOS 1.0 awaiting Apple review' in play,'Gouji web and pending')
j=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',registry,re.S).group(1))
items=next(z for z in j['@graph'] if z['@type']=='ItemList')['itemListElement']
ck([z['position'] for z in items]==list(range(1,len(items)+1)),'JSON-LD item positions')
for name,(appid,price) in APP.items():
 ck(any(z['item'].get('installUrl','').endswith('id'+appid) for z in items),name+' JSON-LD installURL')
root=ET.parse(ROOT/'sitemap.xml').getroot();locs=[v.text for v in root.findall('{*}url/{*}loc')]
ck(len(set(locs))==len(locs),'Unique sitemap URLs')
for u in ['digital.html','runlu-products.html','runlu-invest.html','runlu-ledger.html','external-references.html','play/','heritage-games/']:
 ck('https://runlu.ca/'+u in locs,u+' sitemap discovery')
print(f'PASS {count} verified release snapshot assertions')
