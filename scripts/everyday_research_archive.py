"""Render the ER-002 tools inside the shared research page template."""
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1] / "everyday-research" / "archive"
COPY = json.loads((ROOT / "copy.json").read_text(encoding="utf-8"))
MODEL = json.loads((ROOT / "research-data.json").read_text(encoding="utf-8"))


def planner(labels):
    inputs = "\n".join(
        f'<label>{html.escape(label)}<input name="{name}" type="number" '
        f'inputmode="{"numeric" if name in ("years", "cycle") else "decimal"}" '
        'required aria-describedby="archive-error"></label>'
        for name, label in labels["fields"].items()
    )
    results = "\n".join(
        f'<div><dt>{labels[label]}</dt><dd data-result="{key}"></dd></div>'
        for key, label in [("finalGB", "final"), ("cloudCost", "cloud"),
                           ("localCost", "local"), ("combinedCost", "combined")]
    )
    return f'''<section class="research-tool" id="planner" aria-labelledby="archive-title">
<h2 id="archive-title">{labels["planner"]}</h2>
<p>{labels["assumptions"]}</p>
<p>{labels["limits"]}</p>
<p id="archive-unavailable" role="status" hidden>{labels["unavailable"]}</p>
<form id="archive-planner" autocomplete="off" data-unit="{labels["unit"]}" hidden>
<div class="archive-fields">{inputs}</div>
<button type="reset">{labels["reset"]}</button>
<p class="archive-alert" id="archive-error" role="status" hidden>{labels["invalid"]}</p>
<div id="archive-results" aria-live="polite" data-incomplete="{labels["incomplete"]}">
<p class="archive-alert" id="archive-over-capacity" hidden>{labels["over"]}</p>
<p id="archive-at-capacity" hidden>{labels["equal"]}</p>
<dl class="archive-results">{results}</dl>
</div>
</form>
</section>
'''


def card(labels):
    inputs = []
    for index, value in enumerate(labels["memory"]):
        label = html.escape(value)
        attributes = f'data-card-field="{label}" autocomplete="off"'
        if index < 4:
            inputs.append(f'<label>{label}<input type="text" {attributes}></label>')
        else:
            inputs.append(f'<label class="archive-wide">{label}<textarea rows="3" {attributes}></textarea></label>')
    return f'''<section class="research-tool" id="memory-card" aria-labelledby="memory-title" hidden
  data-title="{labels["card"]}" data-copied="{labels["copied"]}" data-manual="{labels["manual"]}">
<h2 id="memory-title">{labels["card"]}</h2>
<p>{labels["privacy"]}</p>
<div class="archive-fields">{chr(10).join(inputs)}</div>
<div class="archive-actions">
<button type="button" data-copy disabled>{labels["copy"]}</button>
<button type="button" data-download disabled>{labels["download"]}</button>
<button type="button" data-clear>{labels["clear"]}</button>
</div>
<p role="status"></p>
<label for="memory-preview">{labels["preview"]}</label>
<textarea id="memory-preview" rows="7" autocomplete="off" readonly></textarea>
</section>
'''


def insert_tools(manuscript, language):
    labels = {key: html.escape(value) if isinstance(value, str) else value
              for key, value in COPY[language].items()}
    headings = list(re.finditer(r"<h2\b", manuscript))
    after_costs = headings[4].start()
    after_proposal = headings[6].start()
    return (manuscript[:after_costs] + planner(labels) + manuscript[after_costs:after_proposal]
            + card(labels) + manuscript[after_proposal:])
