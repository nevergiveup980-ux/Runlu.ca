"""Export titles and links for the two public editorial collections to stdout."""
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

LANGUAGES = ("en", "zh", "fr", "es")
ROOT = Path(__file__).resolve().parents[1]


class ArticlePage(HTMLParser):
    def __init__(self, filename):
        super().__init__()
        self.ids = set()
        self.links = []
        self.titles = {}
        self.language = None
        self.heading = False
        self.feed((ROOT / filename).read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
        if tag == "article":
            self.language = attrs.get("data-lang") or attrs.get("lang")
        if tag == "h1" and self.language in LANGUAGES:
            self.heading = True
            self.titles[self.language] = ""

    def handle_data(self, data):
        if self.heading:
            self.titles[self.language] += data

    def handle_endtag(self, tag):
        if tag == "h1":
            self.heading = False
        if tag == "article":
            self.language = None


def record(identifier, href, titles):
    if any(not titles.get(lang, "").strip() for lang in LANGUAGES):
        raise ValueError(f"{identifier} has a missing title")
    return {"id": identifier, "href": href, "titles": {
        lang: " ".join(titles[lang].split()) for lang in LANGUAGES
    }}


def export():
    result = subprocess.run(
        ["node", "-p", "JSON.stringify(require('./view-catalog.js'))"],
        cwd=ROOT, check=True, capture_output=True, text=True,
    )
    records = []
    archive = ArticlePage("view-archive-001-010.html")
    for entry in json.loads(result.stdout):
        page, _, anchor = entry["href"].partition("#")
        if not re.fullmatch(r"view-(?:archive-001-010|\d{3}-[a-z0-9-]+)\.html", page):
            raise ValueError(f"Unexpected VIEW path {page}")
        if not (ROOT / page).is_file() or (anchor and anchor not in archive.ids):
            raise ValueError(f"Unresolved link {entry['href']}")
        records.append(record(f"VIEW-{entry['n']}", entry["href"], entry))

    for href in dict.fromkeys(ArticlePage("health.html").links):
        match = re.fullmatch(r"health-view-(\d{3})-[a-z0-9-]+\.html", href)
        if match:
            records.append(record(f"HEALTH-VIEW-{match[1]}", href, ArticlePage(href).titles))
    for key in ("id", "href"):
        if len({item[key] for item in records}) != len(records):
            raise ValueError(f"Duplicate catalog {key}")
    return records


if __name__ == "__main__":
    json.dump(export(), sys.stdout, ensure_ascii=False, indent=2)
    print()
