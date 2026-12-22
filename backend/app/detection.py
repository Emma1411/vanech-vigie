import ipaddress

WEIGHTS = {"critical": 40, "high": 25, "medium": 10, "low": 3}


def finding(severity: str, code: str, detail: str) -> dict[str, str]:
    return {"severity": severity, "code": code, "detail": detail}


def inspect(snapshot: dict) -> list[dict]:
    found = []
    tls = snapshot.get("tls")
    if snapshot["status"] is None:
        found.append(finding("high", "unreachable", "Le site ne répond pas"))
    if tls and not tls["valid"]:
        found.append(finding("critical", "tls_invalid", "Certificat non valide"))
    elif tls and tls["days_left"] < 14:
        found.append(finding("high", "tls_expiring", f"Expiration dans {tls['days_left']} jours"))
    for name, present in (snapshot["headers"] or {}).items():
        if not present:
            found.append(finding("low", "header_missing", name))
    return found


def compare(before: dict, after: dict) -> list[dict]:
    found = []
    for rtype, severity in (("NS", "critical"), ("MX", "high"), ("A", "low"), ("AAAA", "low")):
        old, new = before["dns"][rtype], after["dns"][rtype]
        if rtype == "A" and old is not None and new is not None:
            old = sorted({str(ipaddress.ip_network(f"{ip}/24", strict=False)) for ip in old})
            new = sorted({str(ipaddress.ip_network(f"{ip}/24", strict=False)) for ip in new})
        if old is not None and new is not None and old != new:
            found.append(finding(severity, f"dns_{rtype.lower()}_changed", ", ".join(new)))
    if before["scripts"] is not None and after["scripts"] is not None:
        for domain in sorted(set(after["scripts"]) - set(before["scripts"])):
            found.append(finding("high", "new_script", domain))
    old_headers, new_headers = before["headers"] or {}, after["headers"] or {}
    for name, present in old_headers.items():
        if present and new_headers.get(name) is False:
            found.append(finding("medium", "header_removed", name))
    old_tls, new_tls = before.get("tls"), after.get("tls")
    if old_tls and new_tls and old_tls["issuer"] and new_tls["issuer"]:
        if old_tls["issuer"] != new_tls["issuer"]:
            found.append(finding("medium", "tls_issuer_changed", new_tls["issuer"]))
    return found


def report(snapshot: dict, previous: dict | None) -> dict:
    findings = inspect(snapshot)
    changes = compare(previous, snapshot) if previous else []
    penalty = sum(WEIGHTS[item["severity"]] for item in findings + changes)
    return {
        "score": max(0, 100 - penalty),
        "findings": findings,
        "changes": changes,
        "has_reference": previous is not None,
        "snapshot": snapshot,
    }
