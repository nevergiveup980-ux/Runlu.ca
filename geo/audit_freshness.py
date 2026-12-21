"""Read-only review-date audit; age is not proof of factual staleness."""
from datetime import date
from pathlib import Path
import re
import json
ROOT = Path(__file__).resolve().parents[1]

def audit(today):
    result = []
    for path, pattern, fmt in [
        ("llms.txt", r"Last reviewed: (\d{4}-\d{2}-\d{2})", "%Y-%m-%d"),
        ("about-runlu.html", r"Last reviewed: ([A-Za-z]+ \d{1,2}, \d{4})", "%B %d, %Y"),
    ]:
        from datetime import datetime
        matches = re.findall(pattern, (ROOT / path).read_text(encoding="utf-8"))
        dates = {datetime.strptime(x, fmt).date() for x in matches}
        if len(dates) != 1:
            result.append({"path": path, "status": "missing_or_ambiguous"})
            continue
        reviewed = dates.pop()
        age = (today - reviewed).days
        result.append({"path": path, "reviewed": reviewed.isoformat(), "ageDays": age,
                       "status": "future_date" if age < 0 else "review_due" if age >= 30 else "within_review_window"})
    return result

if __name__ == "__main__":
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument("--as-of", type=date.fromisoformat, default=date.today())
    args = p.parse_args()
    print(json.dumps(audit(args.as_of), indent=2))
