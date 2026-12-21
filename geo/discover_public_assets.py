"""Offline discovery. Emit aggregate review counts only; never promote URLs."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from validate import BLOCKED

ROOT = Path(__file__).resolve().parents[1]
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
EXCLUDED = BLOCKED | {"pulse.html", "private", "admin", "internal", "vault"}

def safe_url(url):
    if not isinstance(url, str) or not re.fullmatch(r"https://runlu\.ca/[A-Za-z0-9._~/-]*", url):
        return False
    p = urlsplit(url)
    parts = p.path.lower().split("/")
    return not ("//" in p.path or any(x in EXCLUDED or x in (".", "..") for x in parts))

def read_sitemap(xml):
    root = ET.fromstring(xml)
    if root.tag != NS + "urlset":
        raise ValueError("Expected sitemap urlset")
    urls = set()
    rejected = 0
    for node in root.findall(NS + "url"):
        loc = node.findall(NS + "loc")
        if len(loc) != 1 or not safe_url(loc[0].text):
            rejected += 1
        else:
            urls.add(loc[0].text)
    return urls, rejected

def discover(public_xml, ai_xml, registry):
    public, rejected = read_sitemap(public_xml)
    ai, ai_rejected = read_sitemap(ai_xml)
    registered = set()
    for a in registry["assets"]:
        if a.get("publicStatus") == "public" and a.get("geoEligible") is True:
            registered.update(u for u in [a["canonicalUrl"], *a.get("translations", {}).values()] if safe_url(u))
    pending = public - ai - registered
    return {"publicAccepted": len(public), "aiAccepted": len(ai),
            "overlap": len(public & ai), "publicRejected": rejected,
            "aiRejected": ai_rejected, "unregisteredReviewCandidates": len(pending),
            "registeredNotInAi": len(registered-ai), "aiOnly": len(ai-public),
            "releaseApproved": False, "reason": "manual_public_eligibility_review_required"}

if __name__ == "__main__":
    print(json.dumps(discover((ROOT/"sitemap.xml").read_text(encoding="utf-8"),
        (ROOT/"sitemap-ai.xml").read_text(encoding="utf-8"),
        json.loads((ROOT/"geo/registry.json").read_text(encoding="utf-8"))), indent=2))
