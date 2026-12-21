"""Read-only public GEO metrics. Never ingest private telemetry."""
import json
from pathlib import Path
from datetime import date, datetime, timezone
from xml.etree import ElementTree as ET
from audit_freshness import audit
ROOT = Path(__file__).resolve().parents[1]

def counts(registry, entity, sitemap, prompts):
    assets = registry["assets"]
    groups = [a["translations"] for a in assets if a.get("translations")]
    urls = {n.text.strip() for n in ET.fromstring(sitemap).findall("{http://www.sitemaps.org/schemas/sitemap/0.9}url/{http://www.sitemaps.org/schemas/sitemap/0.9}loc") if n.text and n.text.strip()}
    return {"aiSitemapUrls": len(urls), "graphNodes": len(entity["@graph"]),
            "registeredAssets": len(assets), "translationGroups": len(groups),
            "multilingualPages": len({u for g in groups for u in g.values()}),
            "plannedExperiments": len(prompts["cases"]) * len(prompts["platforms"]),
            "publicBaselineObserved": 0 if prompts["results"] == [] else None,
            "liveObservedExperiments": None, "citationRate": None,
            "claimAccuracy": None, "crawlerTraffic": None}

def snapshot(revision, as_of):
    def load(path):
        return json.loads((ROOT / path).read_text(encoding="utf-8"))
    return {"definitionVersion": 1, "sourceRevision": revision,
            "generatedUtc": datetime.now(timezone.utc).isoformat(),
            "reviewAsOf": as_of.isoformat(), "sourceType": "public_repository",
            "status": "public_infrastructure_only",
            "metrics": counts(load("geo/registry.json"), load("runlu-entity.json"),
                              (ROOT / "sitemap-ai.xml").read_text(encoding="utf-8"),
                              load("geo/citation-prompts-v1.json")),
            "freshness": audit(as_of)}

if __name__ == "__main__":
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument("--revision", required=True)
    p.add_argument("--as-of", type=date.fromisoformat, default=date.today())
    a = p.parse_args()
    print(json.dumps(snapshot(a.revision, a.as_of), indent=2))
