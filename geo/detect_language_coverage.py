"""Offline language declarations audit, not semantic translation verification."""
import json, hashlib
from html.parser import HTMLParser
from pathlib import Path
from discover_public_assets import ROOT
TARGET={"en","zh-Hans","zh-Hant","fr","es"}
PAGES=("index.html","about-runlu.html","frontiers.html")
def normalize(v):
    return {"zh":"zh-Hans","zh-hans":"zh-Hans","zh-hant":"zh-Hant"}.get(v.lower(),v.lower()) if isinstance(v,str) else None
class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.options=set();self.alternates=set();self.langs=set();self.selects=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="html": self.langs.add(normalize(a.get("lang")))
        if tag=="select":
            self.selects.append("data-runlu-language-select" in a or bool(set((a.get("class") or "").split()) & {"lang-toggle","language-select"}))
        if tag=="option" and self.selects and self.selects[-1]:
            self.options.add(normalize(a.get("value")))
        if tag=="link" and "alternate" in (a.get("rel") or "").lower().split():
            self.alternates.add(normalize(a.get("hreflang")))
    def handle_endtag(self,tag):
        if tag=="select" and self.selects:self.selects.pop()
def inspect(html):
    p=Page();p.feed(html)
    return dict(selectorLanguages=sorted(p.options & TARGET),missingSelectorLanguages=sorted(TARGET-p.options),htmlLanguages=sorted(p.langs & TARGET),alternateLanguages=sorted(p.alternates & TARGET),hasDefaultAlternate="x-default" in p.alternates,selectorDetected=bool(p.options & TARGET),semanticEquivalenceVerified=False,runtimeVerified=False)
def audit(root=ROOT):
    root=Path(root).resolve();pages=[]
    for name in PAGES:
        p=root/name
        if p.is_symlink() or not p.resolve().is_relative_to(root):raise ValueError("unsafe source")
        raw=p.read_bytes()
        pages.append(dict(sourcePath=name,blobSha=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest(),**inspect(raw.decode("utf-8"))))
    p=root/"geo/registry.json"
    if p.is_symlink() or not p.resolve().is_relative_to(root):raise ValueError("unsafe registry")
    raw=p.read_bytes();groups=[]
    for a in json.loads(raw)["assets"]:
        if a.get("publicStatus")=="public" and a.get("geoEligible") is True and a.get("translations"):
            t=a["translations"];groups.append(dict(assetId=a["assetId"],registeredLanguages=sorted(set(t)&TARGET),missingLanguages=sorted(TARGET-set(t)),completeDeclaration=set(t)==TARGET and len(set(t.values()))==5))
    return dict(status="review_only",pages=pages,groups=groups,registryBlobSha=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest(),releaseApproved=False,runtimeVerified=False,semanticEquivalenceVerified=False)
if __name__=="__main__":print(json.dumps(audit(),indent=2))
