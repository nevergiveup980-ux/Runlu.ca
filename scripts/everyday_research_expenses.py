"""Render localized ER-003 expense tools."""
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1] / "everyday-research" / "expenses"
COPY = json.loads((ROOT / "copy.json").read_text(encoding="utf-8"))
MODEL = json.loads((ROOT / "research-data.json").read_text(encoding="utf-8"))

ASSETS = """<meta http-equiv="Content-Security-Policy" content="connect-src 'none'; form-action 'none'">
<link rel="stylesheet" href="archive/archive.css">
<link rel="stylesheet" href="expenses/expenses.css">
<script type="module" src="expenses/tools.mjs"></script>"""


def packed(value):
    return html.escape(json.dumps(value, ensure_ascii=False))


def field(label, kind, key, attributes=""):
    mode = ' inputmode="decimal"' if kind == "number" else ""
    return f'<label>{label}<input type="{kind}" data-{key}{mode} {attributes}></label>'


def results(labels):
    return '<dl class="archive-results" aria-live="polite" data-results>' + "".join(
        f'<div><dt>{html.escape(label)}</dt><dd></dd></div>' for label in labels
    ) + '</dl>'


def projection(labels):
    monthly = "\n".join(
        field(html.escape(label), "number", "monthly",
              f'min="0" step="any" required value="{value}"')
        for label, value in zip(labels["categories"], MODEL["defaults"]["monthly"], strict=True)
    )
    defaults = MODEL["defaults"]
    extra = field(labels["extra"], "number", "extra",
                  f'min="0" step="any" required value="{defaults["annual_extra"]}"')
    years = field(labels["years"], "number", "years",
                  f'min="1" max="30" step="1" required value="{defaults["years"]}"')
    growth = field(labels["growth"], "number", "growth",
                   f'min="0" max="10" step="any" required value="{defaults["annual_growth_fraction"] * 100}"')
    reduction = field(labels["reduction"], "number", "reduction",
                      f'min="0" max="100" step="any" required value="{defaults["reduction_fraction"] * 100}"')
    return f'''<section class="research-tool expense-tool" id="projection" aria-labelledby="projection-title" hidden>
<h2 id="projection-title">{labels["projection"]}</h2>
<p>{labels["projectionNote"]}</p>
<fieldset class="archive-fields"><legend>{labels["monthly"]}</legend>{monthly}</fieldset>
<div class="archive-fields">{extra}{years}{growth}{reduction}</div>
<button type="button" data-reset>{labels["reset"]}</button>
<p class="archive-alert" role="status" data-error hidden>{labels["invalid"]}</p>
{results(labels["projectionResults"])}
</section>'''


def audit(labels):
    one_time = field(labels["oneTime"], "number", "one-time", 'min="0" step="any"')
    name = field(labels["name"], "text", "service-name", 'required autocomplete="off"')
    amount = field(labels["amount"], "number", "charge", 'min="0" step="any" required')
    renewal = field(labels["renewal"], "date", "renewal")
    revised = field(labels["revised"], "number", "revised", 'min="0" step="any" disabled')
    return f'''<section class="research-tool expense-tool" id="expense-audit" aria-labelledby="audit-title" hidden>
<h2 id="audit-title">{labels["audit"]}</h2>
<p>{labels["auditNote"]}</p>
<p>{labels["privacy"]}</p>
<template>
<fieldset><legend></legend>
<div class="archive-fields">
{name}{amount}
<label>{labels["frequency"]}<select data-frequency></select></label>
{renewal}
<label>{labels["decision"]}<select data-decision></select></label>
{revised}
</div>
<button type="button" data-remove>{labels["remove"]}</button>
</fieldset>
</template>
<div data-rows></div>
<div class="archive-actions"><button type="button" data-add>{labels["add"]}</button>
<button type="button" data-reset>{labels["reset"]}</button></div>
<div class="archive-fields">{one_time}</div>
<p class="archive-alert" role="status" data-error hidden>{labels["invalid"]}</p>
{results(labels["auditResults"])}
<div class="archive-actions">
<button type="button" data-copy disabled>{labels["copy"]}</button>
<button type="button" data-download disabled>{labels["download"]}</button>
</div>
<p role="status" data-copy-status></p>
<label for="audit-preview">{labels["preview"]}</label>
<textarea id="audit-preview" rows="7" readonly autocomplete="off"></textarea>
</section>'''


def insert_tools(manuscript, language):
    copy = COPY[language]
    labels = {key: html.escape(value) if isinstance(value, str) else value
              for key, value in copy.items()}
    export_keys = ("row", "audit", "name", "amount", "frequency", "frequencies", "renewal",
                   "decision", "decisions", "revised", "oneTime", "auditResults", "auditNote",
                   "copied", "fallback")
    config = {key: copy[key] for key in export_keys}
    config["currency"] = MODEL["currency"]
    headings = list(re.finditer(r"<h2\b", manuscript))
    after_arithmetic = headings[3].start()
    after_review = headings[7].start()
    return (
        f'<div id="expense-config" data-copy="{packed(config)}" hidden></div>\n'
        + manuscript[:after_arithmetic] + projection(labels) + "\n"
        + manuscript[after_arithmetic:after_review] + audit(labels) + "\n"
        + manuscript[after_review:]
    )
