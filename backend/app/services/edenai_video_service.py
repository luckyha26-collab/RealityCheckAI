"""
Eden AI video deepfake detection service.

Replaces Gemini for video analysis. Eden AI is an aggregator —
this uses it with the "sightengine" provider, currently the
only video deepfake detection provider Eden AI exposes.

Eden AI's video endpoint is ASYNCHRONOUS: submit the file, get
back a public_id, then poll a separate GET endpoint until the
job finishes. That polling is hidden behind analyze(), which is
async and awaited the same way your other detectors are.

IMPORTANT — VERIFY AGAINST YOUR ACCOUNT BEFORE TRUSTING THIS:

1. UPLOAD METHOD: every published Eden AI example for this
   endpoint uses a "file_url" (a public URL) — none show a
   direct file upload. This implementation tries a direct
   multipart upload first (files={"file": f}) since it's the
   only way to avoid routing your video through a third-party
   temporary host, and many Eden AI endpoints accept either
   form — but this specific endpoint accepting multipart is
   NOT confirmed in documentation. RUN A REAL TEST FIRST. If
   it 400s / rejects the file field, that confirms this
   endpoint needs file_url, and the video would need to be
   hosted somewhere public before calling Eden AI (e.g. your
   own S3/Cloudinary, or a temporary host as a last resort).

2. RESULT FIELD NAMES: the exact response schema for a
   finished job was not available in documentation either.
   _extract_score() / _extract_label() check several likely
   field names defensively, and the FULL raw response is
   always printed. Check that printed output on your first
   real test — if parsing looks wrong, the candidate field
   names below are the only thing that needs updating.
"""

import os
import time
import asyncio
from typing import Any, Dict, Optional

import requests
from dotenv import load_dotenv


load_dotenv()


class EdenAIVideoError(RuntimeError):
    pass


class EdenAIVideoDetector:

    SUBMIT_URL = (
        "https://api.edenai.run/v2/video/deepfake_detection_async/"
    )

    PROVIDER = "sightengine"

    POLL_INTERVAL_SECONDS = 5

    POLL_TIMEOUT_SECONDS = 300  # 5 minutes — video jobs can be slow

    REQUEST_TIMEOUT = 60

    def __init__(self) -> None:

        self.api_key = os.getenv("EDENAI_API_KEY")

        if not self.api_key:
            raise ValueError(
                "EDENAI_API_KEY is missing from .env"
            )

    def _headers(self) -> Dict[str, str]:

        return {
            "Authorization": f"Bearer {self.api_key}",
        }

    # =========================================================
    # SUBMIT
    # =========================================================

    def _submit(self, filepath: str) -> str:

        with open(filepath, "rb") as f:

            try:

                response = requests.post(
                    self.SUBMIT_URL,
                    headers=self._headers(),
                    data={"providers": self.PROVIDER},
                    files={"file": f},
                    timeout=self.REQUEST_TIMEOUT,
                )

            except requests.exceptions.RequestException as exc:

                raise EdenAIVideoError(
                    f"Eden AI submit request failed: {exc}"
                ) from exc

        if response.status_code not in (200, 201):

            raise EdenAIVideoError(
                "Eden AI submit HTTP error "
                f"{response.status_code}: {response.text} "
                "(if this is a 400 about file_url being "
                "required, this endpoint does NOT accept a "
                "direct file upload — see module docstring, "
                "point 1)"
            )

        try:
            body = response.json()
        except ValueError as exc:
            raise EdenAIVideoError(
                "Eden AI submit returned invalid JSON."
            ) from exc

        print("===== EDEN AI SUBMIT RESPONSE =====")
        print(body)

        public_id = body.get("public_id")

        if not public_id:
            raise EdenAIVideoError(
                "Eden AI submit succeeded but no public_id "
                f"was returned: {body}"
            )

        return public_id

    # =========================================================
    # POLL
    # =========================================================

    def _poll(self, public_id: str) -> Dict[str, Any]:

        poll_url = f"{self.SUBMIT_URL}{public_id}/"

        deadline = time.time() + self.POLL_TIMEOUT_SECONDS

        while time.time() < deadline:

            try:

                response = requests.get(
                    poll_url,
                    headers=self._headers(),
                    timeout=self.REQUEST_TIMEOUT,
                )

            except requests.exceptions.RequestException as exc:

                raise EdenAIVideoError(
                    f"Eden AI poll request failed: {exc}"
                ) from exc

            if response.status_code != 200:

                raise EdenAIVideoError(
                    "Eden AI poll HTTP error "
                    f"{response.status_code}: {response.text}"
                )

            try:
                body = response.json()
            except ValueError as exc:
                raise EdenAIVideoError(
                    "Eden AI poll returned invalid JSON."
                ) from exc

            # -------------------------------------------------
            # IMPORTANT: the top-level "status" field means
            # "Eden AI has finished processing this job" — it
            # does NOT mean the provider itself succeeded. Per
            # a real response seen in testing:
            #
            #   {"status": "finished", "error": None,
            #    "results": {"sightengine": {
            #        "error": "Provider is currently unavailable",
            #        "final_status": "failed", ...}}}
            #
            # So job-level "finished" + provider-level "failed"
            # can both be true at once. Check both.
            # -------------------------------------------------

            job_status = body.get("status")

            if job_status in ("finished", "succeeded", "success"):

                print("===== EDEN AI FINAL RESPONSE =====")
                print(body)

                return body

            if job_status in ("failed", "error"):

                raise EdenAIVideoError(
                    f"Eden AI job failed: {body}"
                )

            time.sleep(self.POLL_INTERVAL_SECONDS)

        raise EdenAIVideoError(
            f"Eden AI job did not finish within "
            f"{self.POLL_TIMEOUT_SECONDS}s "
            f"(public_id={public_id})"
        )

    # =========================================================
    # PARSE
    # =========================================================

    @staticmethod
    def _extract_score(
        provider_result: Dict[str, Any]
    ) -> Optional[float]:

        candidates = [
            "deepfake_score",
            "ai_score",
            "confidence",
            "score",
        ]

        for key in candidates:

            value = provider_result.get(key)

            if value is not None:

                try:
                    return max(0.0, min(1.0, float(value)))
                except (TypeError, ValueError):
                    continue

        return None

    @staticmethod
    def _extract_label(
        provider_result: Dict[str, Any]
    ) -> Optional[str]:

        candidates = [
            "predicted_label",
            "label",
            "prediction",
        ]

        for key in candidates:

            value = provider_result.get(key)

            if value:
                return str(value).lower().strip()

        return None

    # =========================================================
    # PUBLIC ANALYZE METHOD (async, single arg — matches your
    # existing deepfake.py calling convention)
    # =========================================================

    async def analyze(self, file_path: str) -> Dict[str, Any]:

        if not file_path or not os.path.isfile(file_path):

            raise FileNotFoundError(
                f"Video file not found: {file_path}"
            )

        start_time = time.time()

        def _run_sync() -> Dict[str, Any]:

            print(f"Eden AI analyzing video: {file_path}")

            public_id = self._submit(file_path)

            print(f"Eden AI job submitted, public_id={public_id}")

            body = self._poll(public_id)

            # Correct nested path — see _poll()'s comment.
            provider_result = (
                body.get("results", {}).get(self.PROVIDER, {})
            )

            # -------------------------------------------------
            # PROVIDER-LEVEL FAILURE
            #
            # Eden AI can report the overall job as "finished"
            # while the underlying provider itself failed (e.g.
            # "Provider is currently unavailable"). Surface this
            # distinctly rather than letting it fall through to
            # a confusing "could not extract score" error.
            # -------------------------------------------------

            if provider_result.get("final_status") == "failed":

                raise EdenAIVideoError(
                    f"Eden AI's '{self.PROVIDER}' provider "
                    "failed to process this video: "
                    f"{provider_result.get('error', 'unknown error')}. "
                    "This is a provider-side issue (e.g. an "
                    "outage on Eden AI/Sightengine's end), not "
                    "a bug in this integration — check "
                    "https://app-edenai.instatus.com/ or retry "
                    "later."
                )

            score = self._extract_score(provider_result)

            label = self._extract_label(provider_result)

            if score is not None:

                fake_probability = round(score * 100, 2)

            elif label in {"deepfake", "fake", "manipulated", "ai"}:

                fake_probability = 70.0

                print(
                    "WARNING: no numeric score field found, "
                    "falling back to a fixed estimate based on "
                    "label only. Check the raw response above "
                    "and update _extract_score()."
                )

            elif label in {
                "not_deepfake", "real", "authentic", "human"
            }:

                fake_probability = 10.0

                print(
                    "WARNING: no numeric score field found, "
                    "falling back to a fixed estimate based on "
                    "label only. Check the raw response above "
                    "and update _extract_score()."
                )

            else:

                raise EdenAIVideoError(
                    "Could not extract a usable score or label "
                    f"from Eden AI's response: {provider_result}"
                )

            real_probability = round(100 - fake_probability, 2)

            prediction = (
                "Fake" if fake_probability >= 50.0 else "Real"
            )

            confidence = max(fake_probability, real_probability)

            findings = [
                f"Provider: Eden AI ({self.PROVIDER})",
                f"Fake Probability: {fake_probability:.2f}%",
                f"Real Probability: {real_probability:.2f}%",
                f"Final Classification: {prediction}",
            ]

            if label:
                findings.append(f"Provider label: {label}")

            return {
                "prediction": prediction,
                # duplicated as "verdict" too — some frontend
                # code paths in this project read one or the
                # other; harmless to include both.
                "verdict": prediction.lower(),
                "confidence": confidence,
                "fake_probability": fake_probability,
                "real_probability": real_probability,
                "findings": findings,
            }

        result = await asyncio.to_thread(_run_sync)

        processing_time_ms = round(
            (time.time() - start_time) * 1000, 2
        )

        result["processing_time_ms"] = processing_time_ms

        print(
            f"Eden AI verdict: {result['prediction']}, "
            f"fake_probability: {result['fake_probability']:.2f}%, "
            f"processing time: {processing_time_ms:.2f}ms"
        )

        return result