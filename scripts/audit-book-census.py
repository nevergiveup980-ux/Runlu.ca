#!/usr/bin/env python3
"""Immutable-source book census audit. No network, publication or writes."""
import argparse, hashlib, json, re, sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

class Links(HTMLParser):
    def __init__(self,text): super().__init__(convert_charrefs=True); self.hrefs=[]; self.images=[]; self.feed(text)
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='a' and a.get('href'): self.hrefs.append(a['href'])
        if tag=='img' and a.get('src'): self.images.append(a['src'])

def offer_id(url):
    try: u=urlsplit(url); port=u.port
    except ValueError: return None
    if u.scheme!='https' or u.username or u.password or port not in (None,443): return None
    if u.hostname=='books.apple.com':
        m=re.search(r'/id(\d+)(?:/|$)',u.path);return 'apple:'+m[1] if m else None
    if u.hostname=='books.google.com' or (u.hostname=='play.google.com' and (u.path=='/store/books/details' or u.path.startswith('/store/books/details/'))):
        a=parse_qs(u.query).get('id',[]);return 'google:'+a[0] if len(a)==1 and re.fullmatch(r'[A-Za-z0-9_-]+',a[0]) else None
    if u.hostname=='readmoo.com':
        m=re.fullmatch(r'/book/(\d+)/?',u.path);return 'readmoo:'+m[1] if m else None
    return None

def git_sha(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()

def audit(reg,root):
    errors=[]; sources={}; all_urls=set(); root=Path(root).resolve(); records=reg['works']; seen_ids=set(); owner={}; mapped=set(); states=Counter(); detail_map=Counter()
    for s in reg['sources']:
        path=s['path']; p=(root/path).resolve()
        if path in sources or not p.is_relative_to(root): errors.append('duplicate or unsafe source '+path);continue
        if not p.is_file(): errors.append('missing source '+path);continue
        raw=p.read_bytes(); txt=raw.decode('utf-8'); urls={h for h in Links(txt).hrefs if offer_id(h)}
        if git_sha(raw)!=s['sha']: errors.append('source blob changed '+path)
        if urls!=set(s['storefront_urls']): errors.append('source storefront inventory changed '+path)
        sources[path]=(txt,urls);all_urls.update(urls)
    for w in records:
        rid=w['id']; state=w['state']; states[state]+=1
        if rid in seen_ids: errors.append('duplicate work '+rid)
        seen_ids.add(rid)
        if not all(w['titles'].get(l) for l in ('en','zh','fr','es')):errors.append('missing title '+rid)
        if w['live_verified'] is not False:errors.append('unsupported live verification '+rid)
        ids=set(); ws=set()
        for p in w['source_paths']:
            if p not in sources:errors.append('unknown source '+p)
            else: ws.update(sources[p][1])
            if p not in ('index.html','book/index.html'):detail_map[p]+=1
        for o in w['offers']:
            oid=o['platform_id']
            if oid in ids:errors.append('duplicate platform id in '+rid)
            ids.add(oid)
            if oid in owner and owner[oid]!=rid:errors.append('platform identity assigned twice '+oid)
            owner[oid]=rid
            if not o['urls']:errors.append('empty offer '+oid)
            if o['availability']!='not_live_verified':errors.append('unsupported offer availability '+oid)
            expected_paths={p for p,(_,urls) in sources.items() if set(o['urls']) & urls}
            if set(o['source_paths'])!=expected_paths:errors.append('offer source attribution mismatch '+oid)
            for url in o['urls']:
                if offer_id(url)!=oid or url not in ws:errors.append('unbacked or invalid offer '+url)
                mapped.add(url)
        if bool(w['offers'])!=(state in ('site_claim_with_storefront','storefront_link_only')):errors.append('state/offer mismatch '+rid)
        if state not in ('site_claim_with_storefront','storefront_link_only','site_claim_without_storefront','completed_publication_unconfirmed','explicitly_unpublished','conflicting_publication_evidence'):errors.append('unknown state '+rid)
    if mapped!=all_urls:errors.append('unmapped storefront URLs: '+str(sorted(all_urls-mapped))+'; extra: '+str(sorted(mapped-all_urls)))
    if set(detail_map)!=set(sources)-{'index.html','book/index.html'} or any(n!=1 for n in detail_map.values()):errors.append('detail-page mapping incomplete or duplicate')
    for work in records:
        volumes=work.get('volumes',[])
        expected={'the-tomorrow-protocol':14,'the-lost-meridian':5,'warmth-in-the-night':5}.get(work['id'])
        if expected is not None and [v['number'] for v in volumes]!=list(range(1,expected+1)):errors.append('series volume inventory changed '+work['id'])
        for vol in volumes:
            if vol['store_state'] not in ('unconfirmed','site_claim_without_storefront','review_passed_availability_unconfirmed'):errors.append('unsupported volume store state '+work['id'])
    if reg['mode']!='offline_candidate':errors.append('candidate mode required')
    return errors,{'source_pages':len(sources),'works_or_series':len(records),'storefront_urls':len(mapped),'platform_listing_ids':len(owner),'by_state':dict(sorted(states.items())),'detail_pages':len(detail_map)}

def main():
    p=argparse.ArgumentParser();p.add_argument('--registry',default='data/book-census-candidate.json');p.add_argument('--root',default='.');a=p.parse_args();reg=json.loads(Path(a.registry).read_text());err,counts=audit(reg,a.root);print(json.dumps({'ok':not err,'counts':counts,'errors':err},ensure_ascii=False,indent=2));return bool(err)
if __name__=='__main__':sys.exit(main())
