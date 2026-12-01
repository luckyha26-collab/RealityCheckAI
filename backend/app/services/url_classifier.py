from typing import Any
from app.services.url_heuristics import analyze_url_heuristics, classify_heuristic


def vt_stats(report: dict[str, Any]) -> dict[str, int] | None:
    attrs = report.get("data", {}).get("attributes", {})
    stats = attrs.get("last_analysis_stats") or attrs.get("stats")
    if not isinstance(stats, dict):
        return None
    keys = ["malicious", "suspicious", "harmless", "undetected", "timeout"]
    return {k: int(stats.get(k, 0) or 0) for k in keys}


def classify_url(url: str, report: dict[str, Any] | None, vt_error: str | None = None) -> dict[str, Any]:
    heuristic_score, indicators, heuristic_reasons, strong_phishing_signal = analyze_url_heuristics(url)
    strong = sum(1 for x in indicators if x["weight"] >= 18 and x["status"] == "RISK")

    if report is not None:
        stats = vt_stats(report)
        if stats:
            malicious = stats["malicious"]
            suspicious = stats["suspicious"]
            total = sum(stats.values())

            # Strong local impersonation evidence must not be erased by a currently
            # clean/undetected VT snapshot. This prevents obvious look-alike domains
            # from being labelled SAFE merely because they are new or not yet listed.
            if strong_phishing_signal:
                score = min(100, max(80, heuristic_score))
                reasons = ["Strong local phishing/brand-impersonation indicators were detected."] + heuristic_reasons[:4]
                if malicious:
                    reasons.insert(1, f"VirusTotal also reports {malicious} malicious detection(s).")
                elif suspicious:
                    reasons.insert(1, f"VirusTotal reports {suspicious} suspicious detection(s).")
                else:
                    reasons.insert(1, "VirusTotal did not currently report malicious detections; the local evidence is still strong enough to avoid a SAFE verdict.")
                return {"verdict": "PHISHING / MALICIOUS", "risk_score": score, "reasons": reasons, "indicators": indicators, "stats": stats}

            if malicious >= 1:
                score = min(100, max(70, heuristic_score + 35))
                reasons = [f"VirusTotal reports {malicious} malicious detection(s)."] + heuristic_reasons[:3]
                return {"verdict": "PHISHING / MALICIOUS", "risk_score": score, "reasons": reasons, "indicators": indicators, "stats": stats}

            if suspicious >= 1:
                score = min(100, max(45, heuristic_score + 20))
                reasons = [f"VirusTotal reports {suspicious} suspicious detection(s) and no malicious detections."] + heuristic_reasons[:3]
                return {"verdict": "SUSPICIOUS", "risk_score": score, "reasons": reasons, "indicators": indicators, "stats": stats}

            if heuristic_score >= 25:
                return {"verdict": "SUSPICIOUS", "risk_score": heuristic_score, "reasons": ["VirusTotal did not flag the URL, but local heuristic indicators require caution."] + heuristic_reasons[:4], "indicators": indicators, "stats": stats}

            if total > 0:
                return {"verdict": "SAFE", "risk_score": 5, "reasons": ["VirusTotal returned no malicious or suspicious detections in the available analysis.", "No strong local heuristic risk indicators were found."], "indicators": indicators, "stats": stats}

            return {"verdict": "UNKNOWN / INCONCLUSIVE", "risk_score": 10, "reasons": ["VirusTotal returned insufficient evidence for a confident classification."], "indicators": indicators, "stats": stats}

    verdict = classify_heuristic(heuristic_score, strong, strong_phishing_signal)
    if verdict == "PHISHING / MALICIOUS":
        reasons = ["VirusTotal was unavailable, so the result is based on strong local phishing indicators."] + heuristic_reasons[:4]
    elif verdict == "SUSPICIOUS":
        reasons = ["VirusTotal was unavailable, so the result is based on local heuristic indicators."] + heuristic_reasons[:4]
    else:
        reasons = [vt_error or "VirusTotal analysis was unavailable.", "Local heuristics did not provide enough evidence to call the URL safe."]
    return {"verdict": verdict, "risk_score": heuristic_score, "reasons": reasons, "indicators": indicators, "stats": None}