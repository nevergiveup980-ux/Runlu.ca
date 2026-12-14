"""Render a portable search page from the public-catalog.json build output."""
import json
from pathlib import Path
import sys

template = Path(__file__).with_name("editorial-search.html.in").read_text(encoding="utf-8")
records = json.load(sys.stdin)
payload = json.dumps(records, ensure_ascii=False).replace("<", "\\u003c")
print(template.replace("__CATALOG__", payload))
