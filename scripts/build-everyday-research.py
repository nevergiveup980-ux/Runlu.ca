"""Render the static research pages with Pandoc. Run from any directory."""
import html
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1] / "everyday-research"
ORIGIN = "https://runlu.ca/everyday-research/"
LANGUAGES = {"en": "English", "zh": "中文", "fr": "Français", "es": "Español"}
COPY = json.loads((ROOT / "copy.json").read_text(encoding="utf-8"))
MODEL = json.loads((ROOT / "research-data.json").read_text(encoding="utf-8"))
MOTTO = "Ordinary Life. Extraordinary Insights."


def filename(language, study):
    if language == "en":
        return "er-001.html" if study else ""
    return f"{'er-001' if study else 'index'}-{language}.html"


def calculator(labels):
    fields = [("annual_old_maintenance", "repair"), ("new_depreciation", "depreciation"),
              ("annual_energy_savings", "savings")]
    inputs = "\n".join(
        f'<label for="{name}">{labels[label]} (CAD)<input id="{name}" name="{name}" '
        'type="number" inputmode="decimal" min="0" step="any" required '
        'aria-describedby="scenario-error"></label>'
        for name, label in fields
    )
    results = "\n".join(
        f'<div><dt>{labels[name]}</dt><dd id="{name}"></dd></div>'
        for name in ["old", "new", "difference", "breakEven"]
    )
    return f'''<section class="research-tool" id="calculator" aria-labelledby="calculator-title">
<h2 id="calculator-title">{labels["tool"]}</h2>
<p>{labels["assumptions"]}</p>
<p>{labels["safety"]}</p>
<p id="scenario-unavailable" role="status" hidden>{labels["unavailable"]}</p>
<form id="scenario" hidden>
<div class="scenario-fields">{inputs}</div>
<button type="reset">{labels["reset"]}</button>
<p id="scenario-error" role="status" hidden>{labels["invalid"]}</p>
<div id="scenario-results" data-no-threshold="{labels["noThreshold"]}">
<dl aria-live="polite">{results}</dl>
<figure>
<figcaption>{labels["chart"]}</figcaption>
<p>{labels["yAxis"]}</p>
<canvas id="sensitivity-chart" role="img" aria-label="{labels["chart"]}"></canvas>
<p>{labels["xAxis"]}</p>
<ul class="chart-legend"><li>{labels["old"]}</li><li>{labels["new"]}</li></ul>
</figure>
</div>
</form>
</section>'''


def render(language, study, title, subtitle, manuscript):
    labels = {key: html.escape(value) for key, value in COPY[language].items()}
    locale = "zh-CN" if language == "zh" else language
    page_title = f"{title} | {labels['section']}" if study else labels["section"]
    description = subtitle if study else html.escape(f"{COPY[language]['section']}. {MOTTO} {MODEL['id']} · {html.unescape(title)}")
    canonical = ORIGIN + filename(language, study)
    alternates = "\n".join(
        f'<link rel="alternate" hreflang="{lang}" href="{ORIGIN}{filename(lang, study)}">'
        for lang in LANGUAGES
    )
    current = ' aria-current="page"'
    links = "\n".join(
        f'<a lang="{lang}" hreflang="{lang}" href="./{filename(lang, study)}"'
        f'{current if lang == language else ""}>{name}</a>'
        for lang, name in LANGUAGES.items()
    )
    back = (f'<a href="./{filename(language, False)}">← {labels["section"]}</a>' if study
            else f'<a href="../">← {labels["home"]}</a>')
    if study:
        content = f'''<article class="research-manuscript">
{manuscript}
</article>'''
    else:
        content = f'''<header class="research-intro">
<p class="section-kicker" lang="en">RUNLU</p>
<h1>{labels["section"]}</h1>
<p lang="en">{MOTTO}</p>
</header>
<a class="research-entry" href="./{filename(language, True)}">
<span class="section-kicker">{MODEL["id"]} · V{MODEL["version"]}</span>
<h2>{title}</h2>
<p>{subtitle}</p>
</a>'''
    return f'''<!doctype html>
<html lang="{locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{page_title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{canonical}">
{alternates}
<link rel="alternate" hreflang="x-default" href="{ORIGIN}{filename("en", study)}">
<meta property="og:title" content="{page_title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{canonical}">
<meta property="og:type" content="{"article" if study else "website"}">
<link rel="stylesheet" href="../styles.css">
<link rel="stylesheet" href="research.css">
<script type="module" src="language.mjs"></script>
{'<script type="module" src="calculator.mjs"></script>' if study else ''}
</head>
<body class="research-page">
<header class="research-header">
{back}
<nav class="research-languages" aria-label="{labels["language"]}">
{links}
</nav>
</header>
<main class="research-shell">
{content}
</main>
<footer class="research-footer">
{back}
</footer>
</body>
</html>
'''


for language in LANGUAGES:
    source = ROOT / "manuscripts" / f"ER-001-{language.upper()}.md"
    lines = source.read_text(encoding="utf-8").splitlines()
    title = html.escape(lines[0].removeprefix("# "))
    subtitle = html.escape(lines[2].strip("*"))
    # The manuscripts use level three for their eight major sections.
    manuscript = subprocess.run(
        ["pandoc", "--from=gfm", "--to=html5", "--wrap=none", str(source)],
        check=True, capture_output=True, encoding="utf-8",
    ).stdout.replace("<h3", "<h2").replace("</h3>", "</h2>")
    manuscript = manuscript.replace("<table>", '<div class="research-table"><table>').replace("</table>", "</table></div>")
    # Put the interactive model beside the manuscript's results and break-even discussion.
    fifth_section = list(re.finditer(r"<h2\b", manuscript))[4].start()
    manuscript = (
        manuscript[:fifth_section] + calculator(COPY[language]) + "\n" + manuscript[fifth_section:]
    )
    for study in (False, True):
        page = ROOT / (filename(language, study) or "index.html")
        page.write_text(render(language, study, title, subtitle, manuscript), encoding="utf-8")
