"""Render the three ER-004 calculators in the shared research layout."""
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1] / "everyday-research" / "energy"
COPY = json.loads((ROOT / "copy.json").read_text(encoding="utf-8"))
MODEL = json.loads((ROOT / "research-data.json").read_text(encoding="utf-8"))

ASSETS = """<meta http-equiv="Content-Security-Policy" content="script-src 'self'; connect-src 'none'; form-action 'none'">
<link rel="stylesheet" href="archive/archive.css">
<link rel="stylesheet" href="energy/energy.css">
<script type="module" src="energy/tools.mjs"></script>"""

TOOLS = {
    "bill": (
        {"total": 300, "fixed": 100, "reduction": 20, "investment": 800, "maintenance": 0, "years": 10},
        {"saving": "saving", "monthly": "monthly", "percent": "percent", "annual": "annual",
         "payback": "payback", "net": "net"},
    ),
    "standby": (
        {"watts": 30, "hours": 24, "rate": 0.15, "years": 10},
        {"kwh": "usage", "annual": "annualCost", "total": "total"},
    ),
    "payback": (
        {"watts": 30, "hours": 24, "controller": 2, "rate": 0.15, "investment": 80, "maintenance": 0, "years": 10},
        {"kwh": "kwh", "annual": "annual", "payback": "payback", "net": "lifetime"},
    ),
}


def field(model, key, value, label):
    mode = "numeric" if key == "years" else "decimal"
    return (
        f'<label>{html.escape(label)}<input type="text" inputmode="{mode}" data-field="{key}" '
        f'data-default="{value}" required autocomplete="off" spellcheck="false" '
        f'aria-describedby="{model}-limits {model}-error"></label>'
    )


def tool(model, copy):
    labels = {key: html.escape(value) for key, value in copy.items() if isinstance(value, str)}
    inputs, outputs = TOOLS[model]
    overrides = {"watts": "removed", "years": "life"} if model == "payback" else {}
    fields = "\n".join(
        field(model, key, value, copy["fields"][overrides.get(key, key)])
        for key, value in inputs.items()
    )
    results = "\n".join(
        f'<div><dt>{html.escape(copy["results"][label])}</dt><dd data-result="{key}"></dd></div>'
        for key, label in outputs.items()
    )
    return f'''<section class="research-tool energy-tool" id="energy-{model}" data-energy-model="{model}" aria-labelledby="{model}-title" hidden>
<h2 id="{model}-title">{labels[model]}</h2>
<p>{labels[model + "Note"]}</p>
<p>{labels["assumptions"]}</p>
<p>{labels["safety"] if model != "bill" else labels["privacy"]}</p>
<p id="{model}-limits">{labels["limits"]}</p>
<div class="archive-fields">{fields}</div>
<button type="button" data-reset>{labels["reset"]}</button>
<p id="{model}-error" class="archive-alert" role="status" hidden></p>
<dl class="archive-results" aria-live="polite">{results}</dl>
</section>'''


def insert_tools(manuscript, language):
    copy = COPY[language]
    config = {key: copy[key] for key in ("invalid", "fixedError", "notApplicable", "noPayback", "noInvestment", "overLife")}
    config.update(currency=MODEL["currency"], days=MODEL["days_per_year"])
    packed = html.escape(json.dumps(config, ensure_ascii=False))
    headings = list(re.finditer(r"<h2\b", manuscript))
    before_standby, before_safety, before_winter = (headings[i].start() for i in (2, 3, 5))
    return (
        f'<div id="energy-config" data-copy="{packed}" hidden></div>\n'
        + manuscript[:before_standby] + tool("bill", copy) + "\n"
        + manuscript[before_standby:before_safety] + tool("standby", copy) + "\n"
        + manuscript[before_safety:before_winter] + tool("payback", copy) + "\n"
        + manuscript[before_winter:]
    )
