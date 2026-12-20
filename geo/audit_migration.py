"""Audit additive sitemap migration without changing existing public files."""
import copy
import json
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from validate import ROOT, BLOCKED, validate
from validate_translations import build

NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
Q = lambda name: f"{{{NS}}}{name}"

def safe(url):
    p = urlsplit(url)
    parts = p.path.lower().split("/")
    return (p.scheme == "https" and p.netloc == "runlu.ca"
            and not p.query and not p.fragment and "%" not in p.path
            and "\\" not in p.path and ".." not in parts
            and not any(x in BLOCKED for x in parts))

def main():
    data = json.loads((ROOT / "geo/registry.json").read_text(encoding="utf-8"))
    validate(data)
    groups = build(data)
    old = ET.parse(ROOT / "geo/baseline/sitemap-ai.xml").getroot()
    if old.tag != Q("urlset"):
        raise ValueError("Unexpected sitemap format")
    nodes = old.findall(Q("url"))
    urls = [n.findtext(Q("loc")) for n in nodes]
    if any(not u or not safe(u) for u in urls) or len(set(urls)) != len(urls):
        raise ValueError("Legacy sitemap requires manual review")
    candidates = {a["canonicalUrl"] for a in data["assets"]}
    for group in groups:
        candidates.update(group["versions"].values())
    added = sorted(candidates - set(urls))
    if not all(safe(u) for u in added):
        raise ValueError("Unsafe candidate")
    merged = copy.deepcopy(old)
    for url in added:
        ET.SubElement(ET.SubElement(merged, Q("url")), Q("loc")).text = url
    actual = {n.findtext(Q("loc")) for n in merged.findall(Q("url"))}
    if actual != set(urls) | candidates:
        raise ValueError("Migration mismatch")
    out = ROOT / "geo/preview"
    out.mkdir(exist_ok=True)
    ET.register_namespace("", NS)
    ET.ElementTree(merged).write(out / "sitemap-ai.migration.candidate.xml", encoding="utf-8", xml_declaration=True)
    report = {"legacyCount": len(urls), "addedCount": len(added), "removedCount": 0,
              "candidateCount": len(actual), "added": added,
              "legacyPrivacyReview": "pending", "releaseApproved": False}
    (out / "migration-report.json").write_text(json.dumps(report, indent=2)+"\n", encoding="utf-8")
    print(json.dumps(report))

if __name__ == "__main__":
    main()
