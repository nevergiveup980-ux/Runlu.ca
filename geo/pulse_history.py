"""Pure history analysis; no storage, network, or private telemetry."""
from datetime import datetime, timedelta

KEYS = ("aiSitemapUrls", "graphNodes", "registeredAssets", "translationGroups", "multilingualPages")

def summarize(snapshots):
    days = {}
    for s in snapshots:
        if s["definitionVersion"] != 1 or s["sourceType"] != "public_repository":
            raise ValueError("Incompatible snapshot")
        t = datetime.fromisoformat(s["generatedUtc"])
        if t.utcoffset() != timedelta(0):
            raise ValueError("UTC required")
        d = t.date()
        if d in days and t == days[d][0] and s != days[d][1]:
            raise ValueError("Conflicting snapshots")
        if d not in days or t > days[d][0]:
            days[d] = (t, s)
    if not days:
        return {"observedDays": 0, "latest": None, "windows": {}}
    latest = max(days)
    current = days[latest][1]["metrics"]
    windows = {}
    for n in (7, 30, 90):
        target = latest - timedelta(days=n)
        baseline = days.get(target)
        changes = {}
        for k in KEYS:
            a = baseline[1]["metrics"].get(k) if baseline else None
            b = current.get(k)
            changes[k] = {"delta": b-a if a is not None and b is not None else None,
                          "percent": 100*(b-a)/a if a is not None and a > 0 and b is not None else None}
        windows[str(n)] = {"baselineDate": target.isoformat() if baseline else None,
                           "observedDays": sum(target <= d <= latest for d in days),
                           "changes": changes}
    peaks = {k: max((s["metrics"][k] for _, s in days.values() if s["metrics"].get(k) is not None), default=None) for k in KEYS}
    return {"observedDays": len(days), "latest": latest.isoformat(), "first": min(days).isoformat(), "windows": windows, "observedPeaks": peaks}

