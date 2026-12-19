"""Validate the explicit public GEO registry; standard library only."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
BLOCKED = {"control-center.html", "apple-dashboard.html", "asset-ledger.html", "master-vault.html", "guanshi-vault.html", "core", "pulse"}
CATEGORIES = {"IDENTITY", "SOFTWARE", "PUBLISHING", "KNOWLEDGE", "WELLNESS", "STORIES", "SHORT FICTION", "MUSIC", "PLAY", "STAGE", "RESEARCH", "POETRY"}

def validate(data):
    if data.get("schemaVersion") != 1 or not isinstance(data.get("assets"), list):
        raise ValueError("Invalid registry format")
    ids, urls = set(), set()
    for asset in data["assets"]:
        ident = asset["assetId"]
        url = asset["canonicalUrl"]
        parsed = urlsplit(url)
        parts = parsed.path.lower().split("/")
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", ident) or ident in ids:
            raise ValueError("Invalid or duplicate asset ID")
        if parsed.scheme != "https" or parsed.netloc != "runlu.ca" or parsed.query or parsed.fragment or "%" in parsed.path or ".." in parts or "//" in parsed.path or any(p in BLOCKED for p in parts):
            raise ValueError("Invalid or excluded canonical URL")
        if url in urls or asset.get("publicStatus") != "public" or asset.get("geoEligible") is not True:
            raise ValueError("Duplicate or ineligible asset")
        if asset.get("category") not in CATEGORIES or not asset.get("schemaType") or not asset.get("titles", {}).get("en"):
            raise ValueError("Missing classification or title")
        target = ROOT / parsed.path.lstrip("/")
        if target.is_dir():
            target = target / "index.html"
        if not target.is_file():
            raise ValueError("Missing local canonical target")
        if re.search(r'<meta[^>]*noindex', target.read_text(encoding="utf-8"), re.I):
            raise ValueError("Canonical target marked noindex")
        ids.add(ident)
        urls.add(url)
    return len(ids)

if __name__ == "__main__":
    print(f"Validated {validate(json.loads((ROOT / 'geo/registry.json').read_text(encoding='utf-8')))} assets")
