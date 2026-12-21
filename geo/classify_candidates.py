"""Path-based triage only. Never infer content eligibility or publish URLs."""
import json
from collections import Counter
from urllib.parse import urlsplit
from discover_public_assets import ROOT, read_sitemap, safe_url

def pending_urls(public_xml, ai_xml, registry):
    public, _ = read_sitemap(public_xml)
    ai, _ = read_sitemap(ai_xml)
    registered = {u for a in registry["assets"]
                  if a.get("publicStatus") == "public" and a.get("geoEligible") is True
                  for u in [a["canonicalUrl"], *a.get("translations", {}).values()] if safe_url(u)}
    return sorted(public - ai - registered)

def classify(url):
    if not safe_url(url):
        return "blocked"
    path = urlsplit(url).path.strip("/")
    first = path.split("/")[0].lower()
    groups = {"book":"book_review", "notes":"notes_review",
              "everyday-research":"research_review", "short-fiction":"fiction_review",
              "chronicle":"chronicle_review", "after-threshold":"series_review",
              "last-one-to-leave":"series_review", "privacy":"policy_review"}
    if first in groups:
        return groups[first]
    if "/" not in path:
        if any(x in first for x in ("privacy", "terms", "refund", "cookie")):
            return "policy_review"
        if first in ("", "index.html", "about-runlu.html"):
            return "navigation_review"
        return "root_manual_review"
    return "other_manual_review"

def summarize(urls):
    counts = Counter(classify(u) for u in set(urls))
    return {"candidateCount":sum(counts.values()),"triageCounts":dict(sorted(counts.items())),
            "classificationBasis":"path_only","releaseApproved":False}

if __name__ == "__main__":
    print(json.dumps(summarize(pending_urls((ROOT/"sitemap.xml").read_text(),
          (ROOT/"sitemap-ai.xml").read_text(),json.loads((ROOT/"geo/registry.json").read_text()))),indent=2))
