"""Stage release-named files without replacing legacy inputs."""
import json
import hashlib
from pathlib import Path
from xml.etree import ElementTree as ET
from validate import ROOT

def main():
    src = ROOT / "geo/preview"
    dst = src / "release"
    dst.mkdir(exist_ok=True)
    report = json.loads((src / "migration-report.json").read_text())
    assert report["removedCount"] == 0
    assert report["releaseApproved"] is False
    llms = (src / "llms.migration.candidate.txt").read_text()
    llms = llms.replace("## Additional registered public assets (review candidate)", "## Additional registered public assets")
    llms += "\nHistorical product status statements refer to their stated dates, not necessarily current availability.\n"
    (dst / "llms.txt").write_text(llms, encoding="utf-8")
    for source, name in [("entity.migration.candidate.json", "runlu-entity.json"), ("sitemap-ai.migration.candidate.xml", "sitemap-ai.xml")]:
        (dst / name).write_bytes((src / source).read_bytes())
    graph = json.loads((dst / "runlu-entity.json").read_text())
    assert graph["@graph"][0]["@id"] == "https://runlu.ca/#organization"
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    urls = lambda p: {n.text for n in ET.parse(p).findall("s:url/s:loc", ns)}
    assert urls(ROOT / "geo/baseline/sitemap-ai.xml") <= urls(dst / "sitemap-ai.xml")
    assert len(urls(dst / "sitemap-ai.xml")) == report["candidateCount"]
    (dst / "REVIEW.txt").write_text("Review only; runtime privacy and release approval pending.\n")
    (dst / "SHA256SUMS").write_text("".join(hashlib.sha256(p.read_bytes()).hexdigest() + "  " + p.name + "\n" for p in sorted(dst.iterdir()) if p.name != "SHA256SUMS"))
    print("Release-named staging verified; production inputs unchanged.")

if __name__ == "__main__":
    main()
