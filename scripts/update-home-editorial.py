"""Refresh homepage cards from the public catalog and the Chronicle lead story, or verify with --check."""
import argparse
from html import escape
from html.parser import HTMLParser
import re
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
LABELS = {"VIEW": "RUNLU VIEW", "HEALTH-VIEW": "RUNLU HEALTH VIEW"}


def render(home, records):
    for collection, label in LABELS.items():
        start = f"        <!-- latest:{collection} -->\n"
        end = f"        <!-- /latest:{collection} -->"
        if home.count(start) != 1 or home.count(end) != 1:
            raise ValueError(f"Expected one homepage slot for {collection}")
        before, slot = home.split(start)
        _, after = slot.split(end)
        candidates = [r for r in records if r["id"].rsplit("-", 1)[0] == collection]
        latest = max(candidates, key=lambda r: int(r["id"].rsplit("-", 1)[1]))
        number = latest["id"].rsplit("-", 1)[1]
        titles = latest["titles"]
        attributes = " ".join(f'data-{lang}="{escape(titles[lang], quote=True)}"'
                              for lang in ("en", "zh", "fr", "es"))
        card = (f'        <a class="current-item" href="{escape(latest["href"], quote=True)}">'
                f'<span>{label} · {number}</span><b {attributes}>{escape(titles["en"])}</b></a>\n')
        home = before + start + card + end + after
    return home


class ChronicleLead(HTMLParser):
    """Read the first story selected by the Chronicle landing page."""

    def __init__(self, source):
        super().__init__()
        self.href = None
        self.in_card = False
        self.fields = {}
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a" and self.href is None and "field-card" in attrs.get("class", "").split():
            self.href = attrs.get("href", "")
            self.in_card = True
        if self.in_card and tag in ("h3", "p") and tag not in self.fields:
            self.fields[tag] = attrs

    def handle_endtag(self, tag):
        if tag == "a":
            self.in_card = False

    def localized(self, source_tag, output_tag):
        fields = self.fields.get(source_tag, {})
        titles = {lang: fields.get(f"data-{lang}", "").strip() for lang in ("en", "zh", "fr", "es")}
        if not all(titles.values()):
            raise ValueError(f"Chronicle lead requires four translations for {source_tag}")
        attrs = " ".join(f'data-{lang}="{escape(text)}"' for lang, text in titles.items())
        return f'<{output_tag} {attrs}>{escape(titles["en"])}</{output_tag}>'


def render_chronicle(home, source):
    lead = ChronicleLead(source)
    if not re.fullmatch(r"chronicle/[a-z0-9-]+\.html", lead.href or "") or not (ROOT / lead.href).is_file():
        raise ValueError(f"Invalid Chronicle lead link {lead.href}")
    label = "RUNLU CHRONICLE"
    cards = {
        "chronicle-feature": ("field-card", f'<span class="field-no">{label}</span>'
                              + lead.localized("h3", "h3") + lead.localized("p", "p")),
        "chronicle-current": ("current-item", f"<span>{label}</span>" + lead.localized("h3", "b")),
    }
    for slot, (style, body) in cards.items():
        start, end = f"<!-- {slot} -->", f"<!-- /{slot} -->"
        if home.count(start) != 1 or home.count(end) != 1:
            raise ValueError(f"Expected one homepage slot for {slot}")
        before, rest = home.split(start)
        _, after = rest.split(end)
        home = f'{before}{start}<a class="{style}" href="{lead.href}">{body}</a>{end}{after}'
    return home


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    records = json.loads(subprocess.check_output(
        [sys.executable, str(ROOT / "scripts/export-public-catalog.py")], cwd=ROOT))
    index = ROOT / "index.html"
    home = index.read_text(encoding="utf-8")
    updated = render_chronicle(render(home, records), (ROOT / "chronicle.html").read_text(encoding="utf-8"))
    if home != updated:
        if args.check:
            raise SystemExit("Homepage cards need an update. Run python3 scripts/update-home-editorial.py and commit index.html.")
        index.write_text(updated, encoding="utf-8")


if __name__ == "__main__":
    main()
