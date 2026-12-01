import asyncio
import base64
from typing import Any
import httpx
from app.url_email_config import settings

BASE = "https://www.virustotal.com/api/v3"

class VTError(Exception):
    pass


def url_id(url: str) -> str:
    return base64.urlsafe_b64encode(url.encode()).decode().rstrip("=")

async def _request(method: str, path: str, **kwargs) -> httpx.Response:
    if not settings.virustotal_api_key:
        raise VTError("VirusTotal API key is not configured")
    headers = {"x-apikey": settings.virustotal_api_key, "accept": "application/json"}
    try:
        async with httpx.AsyncClient(timeout=settings.vt_timeout_seconds) as client:
            response = await client.request(method, f"{BASE}{path}", headers=headers, **kwargs)
    except httpx.TimeoutException as exc:
        raise VTError("VirusTotal request timed out") from exc
    except httpx.RequestError as exc:
        raise VTError("VirusTotal network request failed") from exc
    if response.status_code == 429:
        raise VTError("VirusTotal rate limit reached")
    if response.status_code in (401, 403):
        raise VTError("VirusTotal API authentication/permission failed")
    return response

async def get_url_report(url: str) -> dict[str, Any] | None:
    response = await _request("GET", f"/urls/{url_id(url)}")
    if response.status_code == 404:
        return None
    if response.status_code >= 400:
        raise VTError(f"VirusTotal returned HTTP {response.status_code}")
    return response.json()

async def scan_url(url: str) -> str:
    response = await _request("POST", "/urls", data={"url": url})
    if response.status_code >= 400:
        raise VTError(f"VirusTotal URL scan failed with HTTP {response.status_code}")
    return response.json()["data"]["id"]

async def get_analysis(analysis_id: str) -> dict[str, Any]:
    response = await _request("GET", f"/analyses/{analysis_id}")
    if response.status_code >= 400:
        raise VTError(f"VirusTotal analysis request failed with HTTP {response.status_code}")
    return response.json()

async def analyze_url(url: str) -> dict[str, Any]:
    report = await get_url_report(url)
    if report is not None:
        return report

    analysis_id = await scan_url(url)
    latest = None
    for _ in range(max(1, settings.vt_poll_attempts)):
        await asyncio.sleep(settings.vt_poll_delay_seconds)
        latest = await get_analysis(analysis_id)
        status = latest.get("data", {}).get("attributes", {}).get("status")
        if status == "completed":
            break
    # If analysis is still queued, return the analysis object; caller will mark it
    # as incomplete instead of inventing a verdict.
    if latest is None:
        raise VTError("VirusTotal did not return an analysis result")
    return latest