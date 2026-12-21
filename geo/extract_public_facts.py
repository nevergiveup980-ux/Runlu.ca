"""Extract narrowly scoped repository observations; never publish."""
import argparse,hashlib,json,re
from datetime import date
from html.parser import HTMLParser
from discover_public_assets import ROOT
from validate_fact_registry import validate

class DirectoryParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.seasons=set()
        self.languages=set()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="a" and re.fullmatch(r"Read Season (One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten) →",a.get("data-en","")):
            self.seasons.add(a["data-en"])
        if tag=="option" and a.get("value") in {"en","zh","fr","es","zh-Hant"}:
            self.languages.add({"zh":"zh-Hans"}.get(a["value"],a["value"]))

def extract(root,observed_on):
    date.fromisoformat(observed_on)
    facts=[]
    def source(path):
        raw=(root/path).read_bytes()
        return raw.decode("utf-8"),hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
    def add(id,subject,predicate,scope,kind,value,path,url,sha,method):
        facts.append(dict(factId=id,subject=subject,predicate=predicate,scope=scope,valueType=kind,value=value,sourcePath=path,sourceUrl="https://runlu.ca/"+url,blobSha=sha,observedOn=observed_on,method=method,limitations="Repository observation only; not independently verified in production.",reviewStatus="pending",releaseApproved=False,runtimeVerified=False))
    body,sha=source("frontiers.html")
    p=DirectoryParser();p.feed(body)
    if not p.seasons: raise ValueError("No recognized season directory labels")
    add("frontiers-directory-seasons","RUNLU Frontiers","directory_seasons","Distinct recognized season directory link labels; not completed seasons","count",len(p.seasons),"frontiers.html","frontiers.html",sha,"HTML data-en season link labels")
    body,sha=source("about-runlu.html")
    p=DirectoryParser();p.feed(body)
    if not p.languages: raise ValueError("No recognized language options")
    add("about-language-options","About RUNLU","language_options","Recognized page option values; not translation completeness","languages",sorted(p.languages),"about-runlu.html","about-runlu.html",sha,"HTML option values")
    body,sha=source("llms.txt")
    matches=re.findall(r"^Last reviewed: (\d{4}-\d{2}-\d{2})\s*$",body,re.M)
    if len(matches)!=1: raise ValueError("Missing or ambiguous review date")
    date.fromisoformat(matches[0])
    add("llms-review-label","RUNLU llms.txt","declared_review_date","Declared date label, not proof of factual freshness","text",matches[0],"llms.txt","llms.txt",sha,"Exact review date line")
    body,sha=source("geo/registry.json")
    assets=json.loads(body)["assets"]
    ids=[a["assetId"] for a in assets if a.get("publicStatus")=="public" and a.get("geoEligible") is True]
    if len(ids)!=len(set(ids)): raise ValueError("Duplicate eligible asset IDs")
    add("registry-public-assets","RUNLU GEO","eligible_registered_assets","Distinct eligible public asset IDs; not all site content","count",len(ids),"geo/registry.json","geo/registry.json",sha,"JSON eligible asset IDs")
    result=dict(schemaVersion=1,status="review_only",releaseApproved=False,facts=facts)
    errors=validate(result)
    if errors: raise ValueError(str(errors))
    return result

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--observed-on",required=True)
    print(json.dumps(extract(ROOT,p.parse_args().observed_on),ensure_ascii=False,indent=2))
