"""
Job Posting Fraud Detection service (Groq-powered).

Ported from a standalone Flask module into this project's service-class
convention (matching hive_image_service.py / modulate_audio_service.py
etc.) so it plugs into the existing FastAPI router pattern used by
deepfake.py.

Requires:
    pip install groq python-dotenv

.env:
    GROQ_API_KEY=your_api_key_here
"""

import json
import os
from typing import Any, Dict, List

from dotenv import load_dotenv


load_dotenv()


def _log(message: str = "") -> None:
    """print() that can never crash on Windows consoles (cp1252)."""
    try:
        print(message, flush=True)
    except UnicodeEncodeError:
        print(message.encode("ascii", "replace").decode("ascii"), flush=True)

MODEL = "openai/gpt-oss-120b"

SYSTEM_PROMPT = """
You are a professional job fraud detection assistant.

Your task is to carefully analyze a job posting and determine whether
it contains signs of a fake, fraudulent, misleading, or scam job.

Respond with ONLY a valid JSON object.

Required format:

{
    "label": "fraudulent" | "legitimate",
    "fraud_probability": 0,
    "confidence": 0,
    "reasoning": "",
    "red_flags": [
        {
            "reason": "",
            "quote": ""
        }
    ],
    "highlight_terms": []
}

Rules:

1. Output ONLY valid JSON.
2. Do not use Markdown.
3. Do not explain anything outside the JSON.
4. fraud_probability must be between 0 and 100.
5. confidence must be between 0 and 100.
6. If the posting contains strong scam indicators, increase fraud_probability.
7. If the posting appears normal and trustworthy, decrease fraud_probability.
8. If no scam indicators exist, use an empty red_flags array.
9. Every quote in red_flags MUST exist in the supplied job posting.
10. Do not invent quotes.
11. Look for indicators such as:
    - Registration fees
    - Application fees
    - Training fees
    - Security deposits
    - Requests for money
    - Unrealistic salary
    - Guaranteed employment
    - Work-from-home scams
    - No interview required
    - Urgent hiring pressure
    - Suspicious contact information
    - Personal email addresses
    - WhatsApp-only communication
    - Poor or suspicious company information
    - Requests for banking information
    - Requests for identity documents too early
    - Fake company claims
    - Unrealistic benefits
    - Suspicious links
    - Cryptocurrency/payment requests
12. Consider the entire context before making the decision.
"""


class JobFraudAnalysisError(Exception):
    pass


class JobFraudDetector:
    """
    Analyzes job posting text for fraud indicators via Groq's LLM API.

    Unlike the media detectors elsewhere in this project (Hive, Modulate,
    etc.), this one classifies TEXT, not a file — so its analyze() method
    takes raw posting text directly rather than a file path.
    """

    def __init__(self) -> None:

        self.api_key = os.getenv("GROQ_API_KEY")

        if not self.api_key:
            raise ValueError(
                "GROQ_API_KEY is missing from .env"
            )

        # Imported here (not at module level) so a missing package
        # doesn't crash the whole backend at startup.
        try:
            from groq import Groq
        except ImportError as e:
            raise RuntimeError(
                "The 'groq' package is not installed. "
                "Run: pip install groq"
            ) from e

        self.client = Groq(api_key=self.api_key)

    # =========================================================
    # HELPERS
    # =========================================================

    @staticmethod
    def _strip_code_fences(text: str) -> str:

        text = text.strip()

        if text.startswith("```"):

            lines = text.splitlines()

            lines = lines[1:]

            if lines and lines[-1].strip() == "```":
                lines = lines[:-1]

            text = "\n".join(lines)

        return text.strip()

    @staticmethod
    def _extract_json(text: str) -> Dict[str, Any]:
        """Parse JSON, tolerating stray text around the object."""

        try:
            return json.loads(text)
        except json.JSONDecodeError:
            start = text.find("{")
            end = text.rfind("}")
            if start != -1 and end > start:
                return json.loads(text[start:end + 1])
            raise

    @staticmethod
    def _clamp_percentage(value: Any) -> float:

        try:
            value = float(value)
        except (TypeError, ValueError):
            value = 0.0

        return round(max(0.0, min(100.0, value)), 1)

    # =========================================================
    # PUBLIC ANALYZE METHOD
    # =========================================================

    def analyze(self, posting_text: str) -> Dict[str, Any]:

        if not posting_text or not posting_text.strip():
            raise ValueError("Job posting text is empty.")

        if len(posting_text.strip()) < 30:
            raise ValueError(
                "Job posting text is too short to analyze "
                "(minimum 30 characters)."
            )

        prompt = (
            f"{SYSTEM_PROMPT}\n\n"
            "Analyze the following job posting:\n\n"
            "---------------- JOB POSTING ----------------\n\n"
            f"{posting_text}\n\n"
            "-------------- END JOB POSTING --------------\n"
        )

        _log("=" * 70)
        _log("JOB FRAUD ANALYSIS (Groq)")
        _log("=" * 70)
        _log(f"Posting length: {len(posting_text)} chars")

        try:

            response = self.client.chat.completions.create(
                model=MODEL,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": prompt},
                ],
                temperature=0.1,
                response_format={"type": "json_object"},
            )

            raw = response.choices[0].message.content

        except Exception as e:

            raise JobFraudAnalysisError(
                f"Groq API Error: {e}"
            ) from e

        if not raw or not raw.strip():
            raise JobFraudAnalysisError(
                "Groq returned an empty response. Please try again."
            )

        raw = self._strip_code_fences(raw)

        _log("Groq raw response:")
        _log(raw)

        try:
            data = self._extract_json(raw)
        except Exception as e:
            raise JobFraudAnalysisError(
                "Could not parse Groq response as JSON: "
                f"{e}. Response started with: {raw[:200]!r}"
            ) from e

        if not isinstance(data, dict):
            raise JobFraudAnalysisError(
                "Groq response was valid JSON but not an object."
            )

        label = str(data.get("label", "")).lower().strip()

        if label not in ("fraudulent", "legitimate"):
            raise JobFraudAnalysisError(
                f"Unexpected label returned: {label}"
            )

        fraud_probability = self._clamp_percentage(
            data.get("fraud_probability", 0)
        )

        confidence = self._clamp_percentage(
            data.get("confidence", 0)
        )

        real_probability = round(100.0 - fraud_probability, 1)

        red_flags: List[Dict[str, Any]] = data.get("red_flags", []) or []

        highlight_terms = data.get("highlight_terms", []) or []

        reasoning = data.get("reasoning", "")

        # -----------------------------------------------------
        # NORMALIZE TO THIS PROJECT'S CONVENTION
        #
        # Matches the shape used by image/video/audio detectors
        # (prediction/verdict/confidence/fake_probability/
        # real_probability/findings/recommendation), so the
        # frontend can render this with the same component
        # pattern as deepfake results, even though the
        # underlying signal is text-based, not media-based.
        # -----------------------------------------------------

        prediction = "Fake" if label == "fraudulent" else "Real"

        findings: List[str] = []

        if reasoning:
            findings.append(f"Reasoning: {reasoning}")

        for flag in red_flags:

            if not isinstance(flag, dict):
                continue

            reason = flag.get("reason", "")
            quote = flag.get("quote", "")

            if reason and quote:
                findings.append(f'{reason}: "{quote}"')
            elif reason:
                findings.append(reason)

        if not findings:
            findings.append(
                "No specific fraud indicators were identified."
            )

        if prediction == "Fake":
            recommendation = (
                "This posting shows indicators commonly associated "
                "with fraudulent job listings. Do not pay any fees, "
                "share banking details, or provide identity documents "
                "before independently verifying the company through "
                "official channels."
            )
        else:
            recommendation = (
                "No strong fraud indicators were found. This does not "
                "guarantee the posting is legitimate — always verify "
                "the company independently before sharing personal or "
                "financial information."
            )

        result = {
            "prediction": prediction,
            "verdict": prediction.lower(),
            "confidence": confidence,
            "fake_probability": fraud_probability,
            "real_probability": real_probability,
            "detection_type": "text",
            "provider": "Groq (job posting analysis)",
            "findings": findings,
            "recommendation": recommendation,
            "label": label,
            "reasoning": reasoning,
            "red_flags": red_flags,
            "top_terms": [
                {"term": str(term)} for term in highlight_terms
            ],
        }

        _log(
            f"Label: {label}, Fraud probability: {fraud_probability}%, "
            f"Confidence: {confidence}%"
        )
        _log("=" * 70)

        return result
