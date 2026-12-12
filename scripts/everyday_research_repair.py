"""Render the two ER-005 tools in each research edition."""
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1] / "everyday-research" / "repair"
MODEL = json.loads((ROOT / "research-data.json").read_text())
COPY = json.loads((ROOT / "copy.json").read_text())
ASSETS = """<meta http-equiv="Content-Security-Policy" content="script-src 'self'; connect-src 'none'; form-action 'none'">
<link rel="stylesheet" href="archive/archive.css">
<link rel="stylesheet" href="energy/energy.css">
<script type="module" src="repair/tools.mjs"></script>"""


def tool(model, copy, fields, results):
    defaults = MODEL[f"{model}_defaults"]
    inputs = "\n".join(
        f'<label>{copy[key]}<input type="text" inputmode="decimal" data-field="{key}" '
        f'data-default="{defaults[key]}" required autocomplete="off" spellcheck="false" '
        f'aria-describedby="{model}-guidance {model}-error"></label>'
        for key in fields
    )
    outputs = "\n".join(
        f'<div><dt>{copy[label]}</dt><dd data-result="{key}"></dd></div>'
        for key, label in results
    )
    return f'''<section class="research-tool energy-tool" id="repair-{model}" data-repair-model="{model}" aria-labelledby="{model}-title" hidden>
<h2 id="{model}-title">{copy[model]}</h2>
<p>{copy[model + "Note"]}</p>
<p id="{model}-guidance">{copy["horizon"] if model == "risk" else copy["privacy"]}</p>
<div class="archive-fields">{inputs}</div>
<button type="button" data-reset>{copy["reset"]}</button>
<p id="{model}-error" class="archive-alert" role="status" hidden>{copy["invalid"]}</p>
<dl class="archive-results" aria-live="polite">{outputs}</dl>
</section>'''


def insert_tools(manuscript, language):
    original = COPY[language]
    labels = {key: html.escape(value) for key, value in original.items()}
    config = {key: value for key, value in original.items() if key.startswith(("life", "risk"))}
    config.update(currency=MODEL["currency"], years=MODEL["risk_defaults"]["years"])
    packed = html.escape(json.dumps(config, ensure_ascii=False))
    headings = list(re.finditer(r"<h2\b", manuscript))
    risk_start, rest = (headings[i].start() for i in (3, 4))
    annual = tool("annual", labels,
        ("repair", "old_years", "old_energy", "old_maintenance", "new_price", "new_years", "new_energy", "new_maintenance"),
        (("repairCost", "repairCost"), ("replaceCost", "replaceCost"), ("savings", "savings"), ("threshold", "lifeLabel")))
    risk = tool("risk", labels,
        ("repair", "new_price", "new_residual", "old_annual", "new_annual", "probability"),
        (("direct", "direct"), ("success", "success"), ("failure", "failure"), ("expected", "expected"),
         ("savings", "riskSavings"), ("threshold", "riskLabel")))
    return (f'<div id="repair-config" data-copy="{packed}" hidden></div>\n'
            + manuscript[:risk_start] + annual + "\n" + manuscript[risk_start:rest] + risk + "\n" + manuscript[rest:])
