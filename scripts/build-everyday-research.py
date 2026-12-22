"""Render the static research pages with Pandoc. Run from any directory."""
import html
import json
from pathlib import Path
import re
import subprocess

import everyday_research_archive as archive
import everyday_research_expenses as expenses
import everyday_research_energy as energy
import everyday_research_repair as repair
import everyday_research_space as space

ROOT = Path(__file__).resolve().parents[1] / "everyday-research"
ORIGIN = "https://runlu.ca/everyday-research/"
LANGUAGES = {"en": "English", "zh": "中文", "fr": "Français", "es": "Español"}
COPY = json.loads((ROOT / "copy.json").read_text(encoding="utf-8"))
COPY["zh-Hant"] = {"section": "潤廬生活研究所", "home": "返回潤廬首頁", "language": "閱讀語言"}
FIVE_LANGUAGES = {"en": "English", "zh": "简体中文", "zh-Hant": "繁體中文", "fr": "Français", "es": "Español"}
MODEL = json.loads((ROOT / "research-data.json").read_text(encoding="utf-8"))
MOTTO = "Ordinary Life. Extraordinary Insights."


def filename(language, study):
    if language == "en":
        return f"{study}.html" if study else ""
    return f"{study or 'index'}-{language.lower()}.html"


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


def entry(language, model, title, subtitle, fallback=False):
    language_note = ' lang="zh-CN" hreflang="zh"' if fallback else ""
    return f'''<a class="research-entry" href="./{filename(language, model["id"].lower())}"{language_note}>
<span class="section-kicker">{model["id"]} · V{model.get("version", "1.0")}</span>
<h2>{title}</h2>
<p>{subtitle}</p>
</a>'''


def render(language, study, title, subtitle, manuscript, entries=""):
    labels = {key: html.escape(value) for key, value in COPY[language].items()}
    locale = "zh-CN" if language == "zh" else language
    page_title = f"{title} | {labels['section']}" if study else labels["section"]
    description = subtitle if study else html.escape(f"{COPY[language]['section']}. {MOTTO} {space.MODEL['id']} · {html.unescape(title)}")
    canonical = ORIGIN + filename(language, study)
    languages = FIVE_LANGUAGES if study in (None, "er-005", "er-007") else LANGUAGES
    alternates = "\n".join(
        f'<link rel="alternate" hreflang="{lang}" href="{ORIGIN}{filename(lang, study)}">'
        for lang in languages
    )
    current = ' aria-current="page"'
    links = "\n".join(
        f'<a lang="{lang}" hreflang="{lang}" href="./{filename(lang, study)}"'
        f'{current if lang == language else ""}>{name}</a>'
        for lang, name in languages.items()
    )
    back = (f'<a href="./{filename(language, False)}">← {labels["section"]}</a>' if study
            else f'<a href="../">← {labels["home"]}</a>')
    assets = {
        "er-001": '<script type="module" src="calculator.mjs"></script>',
        "er-002": ('<link rel="stylesheet" href="archive/archive.css">\n'
                   '<script type="module" src="archive/planner.mjs"></script>\n'
                   '<script type="module" src="archive/card.mjs"></script>'),
    }
    assets["er-003"] = expenses.ASSETS
    assets["er-004"] = energy.ASSETS
    assets["er-005"] = repair.ASSETS
    assets["er-007"] = space.ASSETS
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
{entries}'''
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
{assets.get(study, '')}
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


for language in FIVE_LANGUAGES:
    entries = []
    for model in (MODEL, archive.MODEL, expenses.MODEL, energy.MODEL, repair.MODEL, space.MODEL):
        study = model["id"].lower()
        fallback = language == "zh-Hant" and study not in ("er-005", "er-007")
        edition = "zh" if fallback else language
        source = ROOT / "manuscripts" / f'{model["id"]}-{edition.upper()}.md'
        lines = [line for line in source.read_text(encoding="utf-8").splitlines() if line.strip()]
        title = html.escape(lines[0].removeprefix("# "))
        subtitle = html.escape(lines[1].strip("*"))
        if fallback:
            entries.append(entry(edition, model, title, subtitle, fallback=True))
            continue
        markdown = source.read_text(encoding="utf-8")
        if study == "er-007":
            markdown = space.with_poem_breaks(markdown)
        manuscript = subprocess.run(
            ["pandoc", "--from=gfm", "--to=html5", "--wrap=none"],
            check=True, capture_output=True, encoding="utf-8", input=markdown,
        ).stdout.replace("<h3", "<h2").replace("</h3>", "</h2>")
        manuscript = manuscript.replace("<table>", '<div class="research-table"><table>').replace("</table>", "</table></div>")
        if study == "er-001":
            fifth_section = list(re.finditer(r"<h2\b", manuscript))[4].start()
            manuscript = manuscript[:fifth_section] + calculator(COPY[language]) + "\n" + manuscript[fifth_section:]
        elif study == "er-002":
            manuscript = archive.insert_tools(manuscript, language)
        elif study == "er-003":
            manuscript = expenses.insert_tools(manuscript, language)
        elif study == "er-004":
            manuscript = energy.insert_tools(manuscript, language)
        elif study == "er-005":
            manuscript = repair.insert_tools(manuscript, language)
        else:
            manuscript = space.insert_tools(manuscript, language)
        page = ROOT / filename(language, study)
        page.write_text(render(language, study, title, subtitle, manuscript), encoding="utf-8")
        entries.append(entry(language, model, title, subtitle))
    landing = ROOT / (filename(language, None) or "index.html")
    landing.write_text(
        render(language, None, title, subtitle, "", "\n".join(entries)), encoding="utf-8",
    )
