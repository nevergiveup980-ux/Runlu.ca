"""Offline classification of claimed crawler identity; no network or raw logs."""
import re
TOKENS = {
    "OAI-SearchBot": ("OpenAI", "search"),
    "GPTBot": ("OpenAI", "training"),
    "ChatGPT-User": ("OpenAI", "user_triggered"),
    "ClaudeBot": ("Anthropic", "training"),
    "Claude-SearchBot": ("Anthropic", "search"),
    "Claude-User": ("Anthropic", "user_triggered"),
    "PerplexityBot": ("Perplexity", "search"),
    "Perplexity-User": ("Perplexity", "user_triggered"),
    "Googlebot": ("Google", "general_search"),
    "bingbot": ("Microsoft", "general_search"),
}

def classify(user_agent):
    """Claims only. No caller-provided flag can elevate identity to verified."""
    matches = [token for token in TOKENS if re.search(
        r"(?<![\w-])" + re.escape(token) + r"(?![\w-])", user_agent or "", re.I)]
    if len(matches) != 1:
        return {"provider": None, "purpose": None,
                "identity": "ambiguous" if matches else "unknown",
                "security": "not_assessed"}
    provider, purpose = TOKENS[matches[0]]
    return {"provider": provider, "purpose": purpose,
            "identity": "claimed_unverified", "security": "not_assessed"}

def aggregate_claims(user_agents):
    counts = {}
    for ua in user_agents:
        c = classify(ua)
        key = (c["provider"] or "unknown", c["purpose"] or "unknown", c["identity"])
        counts[key] = counts.get(key, 0) + 1
    return [{"provider": p, "purpose": u, "identity": i, "requests": n}
            for (p,u,i),n in sorted(counts.items())]
