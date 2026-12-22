"""Render the ER-007 household space tools in the shared research layout."""
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1] / "everyday-research" / "space"
MODEL = json.loads((ROOT / "research-data.json").read_text(encoding="utf-8"))
COPY = json.loads((ROOT / "copy.json").read_text(encoding="utf-8"))
ASSETS = """<meta http-equiv="Content-Security-Policy" content="script-src 'self'; connect-src 'none'; form-action 'none'">
<link rel="stylesheet" href="archive/archive.css">
<link rel="stylesheet" href="energy/energy.css">
<link rel="stylesheet" href="space/space.css">
<script type="module" src="space/tools.mjs"></script>"""


def analysis_tool(labels, inputs, outputs):
    fields = "\n".join(
        f'<label>{escape(inputs[key])}<input type="text" required autocomplete="off" spellcheck="false" '
        f'inputmode="{ "numeric" if key == "y" else "decimal" }" data-input="{key}" data-default="{value}" '
        f'aria-describedby="space-error"></label>'
        for key, value in MODEL["defaults"].items()
    )
    groups = []
    for heading, keys in [
        ("spaceGroup", ("ratio", "original", "allocation", "space", "remaining")),
        ("cashGroup", ("cash", "net", "housing_cash", "payback")),
        ("timeGroup", ("hours", "totalhours", "annualtimevalue", "timevalue")),
    ]:
        values = "".join(f'<div><dt>{escape(outputs[key])}</dt><dd data-output="{key}"></dd></div>' for key in keys)
        groups.append(f'<h3>{labels[heading]}</h3><dl class="archive-results">{values}</dl>')
    return f'''<section class="research-tool energy-tool" id="space-analyzer" aria-labelledby="space-title" hidden>
<h2 id="space-title">{labels["analyzer"]}</h2>
<p>{labels["scenario"]}</p>
<p>{labels["safe"]}</p>
<p>{labels["privacy"]}</p>
<div class="archive-fields">{fields}</div>
<button type="button" data-reset>{labels["reset"]}</button>
<p id="space-error" class="archive-alert" role="status" hidden>{labels["invalid"]}</p>
<div data-results aria-live="polite">{"".join(groups)}</div>
</section>'''


def journal_tool(labels):
    controls = "\n".join(f'<button type="button" data-{key}>{labels[key]}</button>' for key in ("csv", "txt", "clear"))
    return f'''<section class="research-tool energy-tool" id="household-100" aria-labelledby="household-title" hidden>
<h2 id="household-title">{labels["journal"]}</h2>
<p>{labels["safe"]}</p>
<p>{labels["privacy"]}</p>
<div data-editor class="archive-fields"></div>
<div class="archive-actions"><button type="button" data-save>{labels["add"]}</button>
<button type="button" data-cancel hidden>{labels["cancel"]}</button></div>
<p class="archive-alert" data-record-error role="alert" hidden></p>
<label class="household-persist"><input type="checkbox" data-persist aria-describedby="household-storage-warning"> {labels["persist"]}</label>
<p id="household-storage-warning">{labels["persistWarning"]}</p>
<p class="archive-alert" data-storage-error role="alert" hidden>{labels["storageError"]}</p>
<div class="archive-actions">{controls}</div>
<div class="archive-fields" data-filters></div>
<p data-count role="status"></p>
<p data-change role="status"></p>
<div class="household-counts" data-summary></div>
<div data-records></div>
</section>'''


def with_poem_breaks(markdown):
    # Preserve the supplied verse lines in the rendered HTML.
    return re.sub(r'(\n---\n\n)([^\n]+(?:\n[^\n]+){3})(\n\n### )',
                  lambda match: match[1] + "  \n".join(match[2].splitlines()) + match[3], markdown, count=1)


def insert_tools(manuscript, language):
    copy = COPY[language]
    labels = {key: escape(value) for key, value in copy.items() if isinstance(value, str)}
    config = escape(json.dumps({**copy, "currency": MODEL["currency"]}, ensure_ascii=False))
    headings = list(re.finditer(r"<h2\b", manuscript))
    before_six, before_eight = (headings[index].start() for index in (5, 7))
    return (f'<div id="space-config" data-copy="{config}" hidden></div>\n'
            + manuscript[:before_six] + analysis_tool(labels, copy["inputs"], copy["outputs"]) + "\n"
            + manuscript[before_six:before_eight] + journal_tool(labels) + "\n" + manuscript[before_eight:])
