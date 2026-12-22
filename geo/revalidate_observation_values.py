"""Re-extract supported observations using fixed rules, never record-supplied regex."""
import json,re
from extract_public_facts import extract,DirectoryParser
from review_observation_batches import BATCHES,collect
from discover_public_assets import ROOT
PREFIXES=("ordinary-people-meet-ai","ordinary-people-meet-superintelligence","when-humanity-rediscovers-itself","when-humanity-redesigns-the-future","frontiers-season-05")
RULES={f"frontiers-season-{i+1}-links":(p+".html",r'href="('+p+r'-\d{2}\.html)"') for i,p in enumerate(PREFIXES)}
RULES.update({
"wellness-season-groups":("wellness.html",r'href="(#season-group-\d{2})"'),
"wellness-season-six-links":("wellness.html",r'href="(wellness-season-06-\d{2}\.html)"'),
"stories-numbered-labels":("notes.html",r'data-en="STORY (\d+)(?: · VIDEO \d+)?"'),
"stories-philosophy-labels":("notes.html",r'data-en="PHILOSOPHY · (\d+)"'),
"knowledge-explicit-ids":("knowledge/index.html",r'"?id"?\s*:\s*"(RK-\d{4})"')})
SELECTORS={"home-selector-languages":"index.html","frontiers-selector-languages":"frontiers.html","lost-meridian-selector-languages":"book/lost-meridian/index.html"}
LANGS=["en","es","fr","zh-Hans","zh-Hant"]
def canonical(path):
    return "https://runlu.ca/"+(path[:-10] if path.endswith("index.html") and (path=="index.html" or path.endswith("/index.html")) else path)
def expected(root):
    result={f["factId"]:(f["sourcePath"],f["value"]) for f in extract(root,"2026-12-21")["facts"]}
    for ident,(path,pattern) in RULES.items():
        result[ident]=(path,len(set(re.findall(pattern,(root/path).read_text(encoding="utf-8")))))
    for ident,path in SELECTORS.items():
        parser=DirectoryParser();parser.feed((root/path).read_text(encoding="utf-8"))
        result[ident]=(path,sorted(parser.languages))
    path="geo/registry.json"
    groups=[a for a in json.loads((root/path).read_text())["assets"] if a.get("publicStatus")=="public" and a.get("geoEligible") is True and sorted(a.get("translations",{}))==LANGS and len(set(a["translations"].values()))==5]
    for a in groups:
        result[a["assetId"]+"-declared-languages"]=(path,LANGS)
    result["registered-five-language-groups"]=(path,len(groups))
    result["registered-five-language-urls"]=(path,len({u for a in groups for u in a["translations"].values()}))
    path="runlu-entity.json"
    org=next(a for a in json.loads((root/path).read_text())["@graph"] if a["@id"]=="https://runlu.ca/#organization")
    for ident,key in (("brand-name","name"),("brand-canonical-domain","url"),("brand-positioning","description"),("brand-disambiguation","disambiguatingDescription")):
        result[ident]=(path,org[key])
    result["brand-chinese-name"]=(path,next(x for x in org["alternateName"] if x=="润庐"))
    return result
def review(root=ROOT):
    integrity=collect(root)
    if integrity["mismatches"]: raise ValueError("Source integrity mismatch")
    values=expected(root)
    matched=[];mismatched=[];manual=[];url_mismatches=[]
    for batch in BATCHES:
        for f in json.loads((root/batch).read_text())["facts"]:
            ident=f["factId"]
            if canonical(f["sourcePath"])!=f["sourceUrl"]: url_mismatches.append(ident)
            if ident not in values: manual.append(ident)
            elif values[ident]==(f["sourcePath"],f["value"]): matched.append(ident)
            else: mismatched.append(ident)
    return dict(matched=matched,mismatched=mismatched,manual=manual,urlMismatches=url_mismatches,blocked=integrity["blocked"],semanticVerified=False,runtimeVerified=False,releaseApproved=False)
if __name__=="__main__":
    result=review()
    print(json.dumps(result,ensure_ascii=False))
    raise SystemExit(bool(result["mismatched"] or result["urlMismatches"]))
