import os
import time
from typing import Any, Dict

import requests
from dotenv import load_dotenv


load_dotenv()


class AIorNotDetector:
    """
    AI or Not-based image deepfake / AI-generated image detector.

    Replaces SightEngine as the second provider in the fusion
    layer (SightEngine's free tier is limited to 500 ops/day,
    2,000/month; AI or Not's free tier is 20 image checks/month
    but is not currently rate-limited in this project).

    AI or Not returns TWO separate scores worth keeping apart:
      - deepfake.confidence: specifically trained to detect
        face-swaps / manipulated faces (most relevant for
        "is this a deepfake").
      - ai_generated.ai.confidence: detects fully AI-generated
        images (Midjourney, DALL-E, etc.) — different problem
        from "is a real photo's face swapped".

    Whichever is available is used as the primary fake signal;
    when both are present, the higher of the two is used, since
    either being high is a genuine red flag.
    """

    API_URL = "https://api.aiornot.com/v2/image/sync"

    REQUEST_TIMEOUT = 60

    def __init__(self) -> None:
        self.api_key = os.getenv("AIORNOT_API_KEY")

        if not self.api_key:
            raise ValueError(
                "AIORNOT_API_KEY is missing from .env"
            )

    # =========================================================
    # HELPERS
    # =========================================================

    @staticmethod
    def _percentage(value: Any) -> float:

        try:
            value = float(value)
        except (TypeError, ValueError):
            value = 0.0

        value = max(0.0, min(1.0, value))

        return round(value * 100.0, 2)

    @staticmethod
    def _clamp_percentage(value: float) -> float:

        return round(
            max(0.0, min(100.0, float(value))),
            2
        )

    # =========================================================
    # ANALYZE IMAGE
    # =========================================================

    def analyze(self, image_path: str) -> Dict[str, Any]:

        start_time = time.time()

        if not image_path:
            raise ValueError("Image path is empty.")

        if not os.path.exists(image_path):
            raise FileNotFoundError(
                f"Image file not found: {image_path}"
            )

        # -----------------------------------------------------
        # SEND IMAGE TO AI OR NOT
        # -----------------------------------------------------

        try:

            with open(image_path, "rb") as image_file:

                files = {
                    "image": image_file
                }

                headers = {
                    "Authorization": f"Bearer {self.api_key}"
                }

                response = requests.post(
                    self.API_URL,
                    headers=headers,
                    files=files,
                    timeout=self.REQUEST_TIMEOUT
                )

        except requests.exceptions.Timeout as exc:

            raise RuntimeError(
                "AI or Not request timed out."
            ) from exc

        except requests.exceptions.ConnectionError as exc:

            raise RuntimeError(
                "Unable to connect to AI or Not."
            ) from exc

        except requests.exceptions.RequestException as exc:

            raise RuntimeError(
                f"AI or Not connection error: {str(exc)}"
            ) from exc

        if response.status_code != 200:

            raise RuntimeError(
                "AI or Not HTTP error "
                f"{response.status_code}: "
                f"{response.text}"
            )

        try:

            result = response.json()

        except ValueError as exc:

            raise RuntimeError(
                "AI or Not returned an invalid JSON response."
            ) from exc

        print()
        print("=" * 60)
        print("===== AI OR NOT RESPONSE =====")
        print(result)
        print("=" * 60)
        print()

        report = result.get("report", {})

        if not isinstance(report, dict):

            raise RuntimeError(
                "AI or Not response does not contain "
                "a valid 'report' object."
            )

        # -----------------------------------------------------
        # AI-GENERATED SCORE
        # -----------------------------------------------------

        ai_generated_section = report.get("ai_generated") or {}

        ai_generated_probability = self._percentage(
            (ai_generated_section.get("ai") or {}).get(
                "confidence", 0.0
            )
        )

        # -----------------------------------------------------
        # DEEPFAKE SCORE
        #
        # deepfake report can be null if it wasn't run/errored,
        # so this is handled defensively.
        # -----------------------------------------------------

        deepfake_section = report.get("deepfake") or {}

        deepfake_probability = self._percentage(
            deepfake_section.get("confidence", 0.0)
        )

        deepfake_is_detected = bool(
            deepfake_section.get("is_detected", False)
        )

        # -----------------------------------------------------
        # FINAL FAKE PROBABILITY
        #
        # Use the stronger of the two independent signals,
        # same approach as the SightEngine integration this
        # replaces.
        # -----------------------------------------------------

        fake_probability = self._clamp_percentage(
            max(ai_generated_probability, deepfake_probability)
        )

        real_probability = self._clamp_percentage(
            100.0 - fake_probability
        )

        if fake_probability >= 50.0:

            prediction = "Fake"
            confidence = fake_probability

        else:

            prediction = "Real"
            confidence = real_probability

        confidence = self._clamp_percentage(confidence)

        processing_time_ms = round(
            (time.time() - start_time) * 1000,
            2
        )

        findings = [

            (
                "AI Generated Probability: "
                f"{ai_generated_probability:.2f}%"
            ),

            (
                "Deepfake Probability: "
                f"{deepfake_probability:.2f}% "
                f"(flagged: {deepfake_is_detected})"
            ),

            (
                "Fake Probability: "
                f"{fake_probability:.2f}%"
            ),

            (
                "Real Probability: "
                f"{real_probability:.2f}%"
            ),

            (
                "Detection Method: "
                "Highest AI-generated / Deepfake signal"
            ),

            (
                "Final Classification: "
                f"{prediction}"
            )
        ]

        print(
            f"AI Generated Probability : "
            f"{ai_generated_probability:.2f}%"
        )

        print(
            f"Deepfake Probability     : "
            f"{deepfake_probability:.2f}%"
        )

        print(
            f"Fake Probability         : "
            f"{fake_probability:.2f}%"
        )

        print(
            f"Prediction               : "
            f"{prediction}"
        )

        print(
            f"Processing Time          : "
            f"{processing_time_ms:.2f} ms"
        )

        print()

        return {

            "prediction": prediction,

            "confidence": confidence,

            "fake_probability": fake_probability,

            "real_probability": real_probability,

            "ai_generated_probability": ai_generated_probability,

            "deepfake_probability": deepfake_probability,

            "processing_time_ms": processing_time_ms,

            "provider": "AI or Not",

            "findings": findings,
        }