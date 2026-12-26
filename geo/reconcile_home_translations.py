"""Offline exact-source translation reuse; never writes production HTML."""
import re
import hashlib

def reconcile(html, previous):
    lookup = {}
    for e in previous["entries"]:
        s,t=e["source"],e["translation"]
        if t is not None and (not isinstance(t,str) or not t.strip()):
            raise ValueError("invalid translation")
        if s in lookup and lookup[s]!=t:
            raise ValueError("conflicting historical translations")
        lookup[s]=t
    sources=re.findall(r'data-zh="([^"]*)"',html)
    if not sources:
        raise ValueError("no source attributes")
    entries=[dict(id=i+1,source=s,translation=lookup.get(s)) for i,s in enumerate(sources)]
    raw=html.encode("utf-8")
    return dict(schemaVersion=1,status="review_only",releaseApproved=False,sourcePath="index.html",sourceBlobSha=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest(),language="zh-Hant",entries=entries,reusedOccurrences=sum(e["translation"] is not None for e in entries),pendingUnique=sorted({e["source"] for e in entries if e["translation"] is None}),retiredSources=sorted(set(lookup)-set(sources)))
