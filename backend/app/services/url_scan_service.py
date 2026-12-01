from urllib.parse import urlparse
from app.services.virustotal import analyze_url, VTError
from app.services.url_classifier import classify_url


def normalize_url(raw: str) -> str:
    value = raw.strip()
    if not value:
        raise ValueError("URL is required")
    if not value.lower().startswith(("http://", "https://")):
        value = "https://" + value
    parsed = urlparse(value)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ValueError("Enter a valid HTTP/HTTPS URL")
    if parsed.username or parsed.password:
        # Keep the input analyzable, but make the risk visible in heuristics.
        pass
    return value

async def analyze_url_input(raw: str) -> dict:
    url = normalize_url(raw)
    report = None
    error = None
    try:
        report = await analyze_url(url)
    except VTError as exc:
        error = str(exc)
    result = classify_url(url, report, error)
    return {
        "success": True,
        "verdict": result["verdict"],
        "risk_score": result["risk_score"],
        "source": "VirusTotal + local heuristics" if report else "Local heuristics (VirusTotal unavailable)",
        "url": url,
        "reasons": result["reasons"],
        "indicators": result["indicators"],
        "vt": result.get("stats"),
        "error": error,
    }