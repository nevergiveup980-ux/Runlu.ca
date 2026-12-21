"""Offline structural review only; never authorizes deployment."""
GATES = ("http_baseline", "hosting_mode_and_route_precedence",
         "exact_alias_compatibility", "isolated_preview",
         "rollback_verified", "owner_activation_approval")

def review(document):
    errors = []
    if not isinstance(document, dict):
        document = {}
        errors.append("invalid_document")
    if type(document.get("schemaVersion")) is not int or document.get("schemaVersion") != 1:
        errors.append("invalid_schema")
    if type(document.get("budgetCAD")) is not int or document.get("budgetCAD") != 0:
        errors.append("invalid_budget")
    for key in ("releaseApproved", "productionWritesAllowed"):
        if document.get(key) is not False:
            errors.append("unsafe_" + key)
    records = document.get("gates")
    if not isinstance(records, list):
        records = []
        errors.append("invalid_gates")
    seen = {}
    for record in records:
        if not isinstance(record, dict) or not isinstance(record.get("id"), str):
            errors.append("invalid_gate")
            continue
        key = record["id"]
        if key not in GATES or key in seen:
            errors.append("unknown_or_duplicate_gate")
            continue
        status = record.get("status")
        if status not in ("pending", "blocked", "submitted"):
            errors.append("invalid_status")
            status = "blocked"
        if status == "submitted" and not (
            isinstance(record.get("evidenceReference"), str)
            and record["evidenceReference"].strip()
        ):
            errors.append("missing_evidence_reference")
            status = "blocked"
        seen[key] = status
    missing = [key for key in GATES if key not in seen]
    if missing:
        errors.append("missing_gates")
    return {"status": "blocked" if errors or any(seen.get(k) != "submitted" for k in GATES)
            else "ready_for_manual_review",
            "errors": errors, "pendingGates": [k for k in GATES if seen.get(k) != "submitted"],
            "evidenceVerified": False, "releaseApproved": False,
            "productionWritesAllowed": False}
