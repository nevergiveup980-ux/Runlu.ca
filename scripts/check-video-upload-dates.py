#!/usr/bin/env python3
"""Audit VideoObject dates in static HTML; nonzero exit on invalid metadata."""
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[1]
FORMAT = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})\Z")

def validate_date(value):
    if not isinstance(value, str) or not FORMAT.fullmatch(value):
        return "expected ISO 8601 date-time with explicit timezone"
    try:
        if value[-1] != "Z" and (int(value[-5:-3]) > 23 or int(value[-2:]) > 59):
            return "invalid timezone offset"
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return "invalid calendar date or time"
    if parsed > datetime.now(timezone.utc):
        return "future publication date"
    return None

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.parts = []
        self.blocks = []
    def handle_starttag(self, tag, attrs):
        if tag == "script" and dict(attrs).get("type", "").lower() == "application/ld+json":
            self.active = True
            self.parts = []
    def handle_data(self, data):
        if self.active:
            self.parts.append(data)
    def handle_endtag(self, tag):
        if tag == "script" and self.active:
            self.blocks.append("".join(self.parts))
            self.active = False

def objects(value):
    if isinstance(value, dict):
        types = value.get("@type", [])
        if isinstance(types, str):
            types = [types]
        if isinstance(types, list) and any(t in ("VideoObject", "https://schema.org/VideoObject", "http://schema.org/VideoObject") for t in types):
            yield value
        for child in value.values():
            yield from objects(child)
    elif isinstance(value, list):
        for child in value:
            yield from objects(child)

def main():
    errors = []
    seen = {}
    count = 0
    for path in sorted(ROOT.rglob("*.html")):
        if any(p in (".git", "node_modules", ".venv") for p in path.relative_to(ROOT).parts):
            continue
        page = Page()
        page.feed(path.read_text(encoding="utf-8"))
        for block in page.blocks:
            try:
                data = json.loads(block)
            except ValueError as exc:
                errors.append(f"{path.relative_to(ROOT)}: malformed JSON-LD: {exc}")
                continue
            for video in objects(data):
                count += 1
                value = video.get("uploadDate")
                error = validate_date(value)
                if error:
                    errors.append(f"{path.relative_to(ROOT)}: {video.get('name')}: {error}: {value!r}")
                url = video.get("contentUrl")
                if isinstance(url, str) and url:
                    if url in seen and seen[url] != value:
                        errors.append(f"{path.relative_to(ROOT)}: inconsistent uploadDate for {url}")
                    seen[url] = value
    if not count:
        errors.append("No VideoObject entries found")
    print(f"Audited {count} VideoObject entries; {len(errors)} errors")
    for error in errors:
        print(error)
    return int(bool(errors))

if __name__ == "__main__":
    sys.exit(main())
