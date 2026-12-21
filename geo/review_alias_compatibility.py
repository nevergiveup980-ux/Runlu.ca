"""Offline compatibility gate for exact-path redirect candidates."""
import json
from urllib.parse import urlsplit
from discover_public_assets import ROOT, read_sitemap, safe_url
from generate_url_redirects import generate

def review(data, public_xml, ai_xml, registry, root=ROOT):
    generated=generate(data,root)
    errors=set(generated["reasonCodes"])
    public,pr=read_sitemap(public_xml)
    ai,ar=read_sitemap(ai_xml)
    registered=set()
    for a in registry["assets"]:
        registered.update([a["canonicalUrl"],*a.get("translations",{}).values()])
    if pr or ar or any(not safe_url(u) for u in registered):
        errors.add("invalid_existing_url")
    protected=public|ai|registered
    paths={urlsplit(u).path for u in protected if safe_url(u)}
    aliases=data.get("aliases",[]) if isinstance(data,dict) else []
    sources={a["source"] for a in aliases if isinstance(a,dict) and isinstance(a.get("source"),str)} if isinstance(aliases,list) else set()
    collisions=sources&paths
    if collisions: errors.add("protected_url_collision")
    # Model exact matches only; hosting normalization is a separate runtime gate.
    descendants={p for p in paths if any(s.endswith("/") and p.startswith(s) and p!=s for s in sources)}
    return {"status":"blocked" if errors else "ready_for_manual_review","reasonCodes":sorted(errors),"publicUrls":len(public),"aiUrls":len(ai),"registeredUrls":len(registered),"protectedUniqueUrls":len(protected),"exactCollisions":len(collisions),"protectedDescendants":len(descendants),"releaseApproved":False,"runtimeAccessVerified":False}

if __name__=="__main__":
    result=review(json.loads((ROOT/"geo/url-alias-candidates.json").read_text()),(ROOT/"sitemap.xml").read_text(),(ROOT/"sitemap-ai.xml").read_text(),json.loads((ROOT/"geo/registry.json").read_text()))
    print(json.dumps(result,indent=2))
    raise SystemExit(result["status"]=="blocked")
