"""Refresh the two homepage cards from export-public-catalog.py, or verify with --check."""
import argparse
from html import escape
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    records = json.loads(subprocess.check_output(
        [sys.executable, str(ROOT / "scripts/export-public-catalog.py")], cwd=ROOT))
    index = ROOT / "index.html"
    home = index.read_text(encoding="utf-8")
    updated = render(home, records)
    if home != updated:
        if args.check:
            raise SystemExit("Homepage cards need an update. Run python3 scripts/update-home-editorial.py and commit index.html.")
        index.write_text(updated, encoding="utf-8")


if __name__ == "__main__":
    main()
