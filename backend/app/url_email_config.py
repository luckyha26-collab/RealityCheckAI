"""
Settings for the URL and Email detection modules.

Read from backend/.env:

    VIRUSTOTAL_API_KEY=your-virustotal-key
    VT_TIMEOUT_SECONDS=12
    VT_POLL_ATTEMPTS=2
    VT_POLL_DELAY_SECONDS=2
    MAX_EMAIL_BYTES=2000000
    MAX_URLS_PER_EMAIL=3

Without a VirusTotal key the URL module still works, using local
heuristics only.
"""

import os
from dataclasses import dataclass

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass


def _number(name: str, default, cast):
    raw = os.getenv(name, "").strip()

    if not raw:
        return default

    try:
        return cast(raw)
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    virustotal_api_key: str
    vt_timeout_seconds: float
    vt_poll_attempts: int
    vt_poll_delay_seconds: float
    max_email_bytes: int
    max_urls_per_email: int


settings = Settings(
    virustotal_api_key=os.getenv("VIRUSTOTAL_API_KEY", "").strip(),
    vt_timeout_seconds=_number("VT_TIMEOUT_SECONDS", 12.0, float),
    vt_poll_attempts=_number("VT_POLL_ATTEMPTS", 2, int),
    vt_poll_delay_seconds=_number("VT_POLL_DELAY_SECONDS", 2.0, float),
    max_email_bytes=_number("MAX_EMAIL_BYTES", 2_000_000, int),
    max_urls_per_email=_number("MAX_URLS_PER_EMAIL", 3, int),
)