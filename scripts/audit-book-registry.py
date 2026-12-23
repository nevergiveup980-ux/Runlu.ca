#!/usr/bin/env python3
"""Offline candidate inventory guard. No network, generation or site writes."""
import argparse, json, re, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

LANGS=('en','zh','fr','es')
class Node:
    def __init__(self,tag='',attrs=()): self.tag=tag; self.attrs=dict(attrs); self.children=[]; self.text=[]
    def walk(self):
        yield self
        for c in self.children: yield from c.walk()
    def has(self,cls): return cls in self.attrs.get('class','').split()
    def visible(self): return ' '.join(' '.join(self.text+[c.visible() for c in self.children]).split())
class Parse(HTMLParser):
    def __init__(self,s):
        super().__init__(convert_charrefs=True); self.root=Node(); self.stack=[self.root]; self.feed(s)
    def handle_starttag(self,tag,attrs):
        n=Node(tag,attrs); self.stack[-1].children.append(n)
        if tag not in {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}: self.stack.append(n)
    def handle_startendtag(self,tag,attrs):
        n=Node(tag,attrs); self.stack[-1].children.append(n)
    def handle_endtag(self,tag):
        for i in range(len(self.stack)-1,0,-1):
            if self.stack[i].tag==tag: del self.stack[i:]; break
    def handle_data(self,data): self.stack[-1].text.append(data)
def source(path): return Parse(Path(path).read_text(encoding='utf-8')).root

def vendor(href):
    try: u=urlsplit(href)
    except ValueError: return None
    if u.scheme!='https' or u.username or u.password: return None
    if u.hostname=='books.apple.com':
        m=re.search(r'/id(\d+)(?:/|$)',u.path)
        return 'apple:'+m.group(1) if m else None
    if u.hostname=='books.google.com' or (u.hostname=='play.google.com' and u.path=='/store/books/details'):
        ids=parse_qs(u.query).get('id',[])
        return 'google:'+ids[0] if len(ids)==1 and re.fullmatch(r'[A-Za-z0-9_-]+',ids[0]) else None
    return None

def links(n): return [x.attrs['href'] for x in n.walk() if x.tag=='a' and x.attrs.get('href')]
def localized(n):
    return {k:n.attrs['data-'+k] for k in (*LANGS,'zh-tw') if 'data-'+k in n.attrs}
def homepage_cards(root):
    areas=[n for n in root.walk() if n.attrs.get('id')=='book-preview']
    if len(areas)!=1: raise ValueError('expected exactly one homepage book-preview')
    out=[]
    for n in areas[0].walk():
        if not n.has('book-preview-card'): continue
        cover=next((x.attrs.get('src') for x in n.walk() if x.has('book-preview-cover')),None)
        copy=[{'tag':x.tag,'text':x.visible(),'languages':localized(x)} for x in n.walk() if localized(x) and x.tag in {'h2','h3','p','a','div'}]
        out.append({'cover':cover,'links':links(n),'localized_copy':copy})
    return out

def catalog_inventory(root):
    return sorted(set(h for h in links(root) if vendor(h)))

def audit(reg,home,cat):
    errors=[]; records=reg['works']; actual=homepage_cards(home); seen=set(); ids=set(); ordered=[]; owners={}
    for rec in records:
        rid=rec['id'];
        if rid in ids: errors.append('duplicate work id: '+rid)
        ids.add(rid)
        if not all(rec['titles'].get(k) for k in LANGS): errors.append('missing title language: '+rid)
        if rec['publication_state']!='listed_in_snapshot': errors.append('unverified state: '+rid)
        card=rec.get('homepage_card')
        if card is not None:
            ordered.append(card)
            if not {h for h in card['links'] if vendor(h)} <= set(rec['store_links']): errors.append('homepage storefront assigned to wrong work: '+rid)
            for block in card['localized_copy']:
                if block['languages'] and not all(block['languages'].get(k) for k in LANGS): errors.append('missing card translation: '+rid)
        if len(rec['store_links']) != len(set(rec['store_links'])): errors.append('duplicate storefront URL within work: '+rid)
        for h in rec['store_links']:
            code=vendor(h)
            if not code: errors.append('invalid storefront URL: '+h); continue
            if code in owners and owners[code]!=rid: errors.append('duplicate edition across works: '+code)
            owners[code]=rid; seen.add(h)
    if actual!=ordered: errors.append('homepage cards differ from the registered exact ordered snapshot')
    home_vendor={h for c in actual for h in c['links'] if vendor(h)}
    cat_vendor=set(catalog_inventory(cat))
    if home_vendor|cat_vendor!=seen: errors.append('storefront URL inventory mismatch: missing='+str(sorted((home_vendor|cat_vendor)-seen))+' extra='+str(sorted(seen-(home_vendor|cat_vendor))))
    if cat_vendor!=set(reg['catalog_direct_store_links']): errors.append('catalog direct storefront inventory changed')
    if links(cat)!=reg['catalog_all_links']: errors.append('catalog link sequence changed; review catalog-only works before migration')
    return errors,{'work_records':len(records),'homepage_cards':len(actual),'direct_store_urls':len(seen),'distinct_store_edition_ids':len(owners),'catalog_direct_store_urls':len(cat_vendor),'catalog_all_links':len(links(cat))}

def main():
    p=argparse.ArgumentParser();p.add_argument('--registry',default='data/book-registry-candidate.json');p.add_argument('--home',default='index.html');p.add_argument('--catalog',default='book/index.html');a=p.parse_args()
    reg=json.loads(Path(a.registry).read_text(encoding='utf-8'));errors,metrics=audit(reg,source(a.home),source(a.catalog));print(json.dumps({'ok':not errors,'counts':metrics,'errors':errors},indent=2,ensure_ascii=False));return bool(errors)
if __name__=='__main__': sys.exit(main())
