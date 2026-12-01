import os
import time
import asyncio
from typing import Any, Dict

from dotenv import load_dotenv
from realitydefender import RealityDefender


load_dotenv()


class RealityDefenderVideoDetector:
    """
    Reality Defender video deepfake detector.

    Replaces the Eden AI (Sightengine) video integration —
    Eden AI's video pipeline returned "Provider is currently
    unavailable" during testing, and Sightengine is the only
    provider Eden AI exposes for video, so there was no
    alternate provider to switch to within Eden AI.

    Reality Defender's SDK (pip install realitydefender)
    confirms video support (.mp4/.mov, up to 250MB) using the
    same generic upload() + get_result() flow already proven
    to work for audio/image detection earlier in this project.

    Free tier: 50 scans/month, shared across whatever media
    types you send to Reality Defender. Since nothing else in
    this project currently uses Reality Defender (Hive handles
    images, Modulate handles audio), video gets the full
    50/month.

    VERIFY BEFORE TRUSTING IN PRODUCTION: the exact field
    names below (status, score, models) were confirmed against
    Reality Defender's own SDK source/docs for image and audio
    earlier in this project — video is expected to return the
    same shape (per their SDK's generic design) but this has
    not been independently tested against a real video file.
    The full raw response is printed either way — check it on
    your first real test.
    """

    def __init__(self) -> None:

        self.api_key = os.getenv("REALITY_DEFENDER_API_KEY")

        if not self.api_key:
            raise ValueError(
                "REALITY_DEFENDER_API_KEY is missing from .env"
            )

        self.client = RealityDefender(api_key=self.api_key)

    @staticmethod
    def _percentage(value: Any) -> float:

        try:
            value = float(value)
        except (TypeError, ValueError):
            value = 0.0

        return round(max(0.0, min(1.0, value)) * 100.0, 2)

    async def analyze(self, file_path: str) -> Dict[str, Any]:

        start_time = time.time()

        if not file_path or not os.path.isfile(file_path):

            raise FileNotFoundError(
                f"Video file not found: {file_path}"
            )

        print(f"[Reality Defender Video] Uploading: {file_path}")

        upload_response = await self.client.upload(
            file_path=file_path
        )

        print(
            f"[Reality Defender Video] Upload response: "
            f"{upload_response}"
        )

        if not isinstance(upload_response, dict):

            raise RuntimeError(
                "Reality Defender returned an unexpected "
                "upload response."
            )

        request_id = upload_response.get("request_id")

        if not request_id:

            raise RuntimeError(
                "Reality Defender upload succeeded but no "
                "request_id was returned."
            )

        print(
            f"[Reality Defender Video] Waiting for result "
            f"(request_id={request_id})..."
        )

        result = await self.client.get_result(request_id)

        print(f"[Reality Defender Video] Raw result: {result}")

        if not isinstance(result, dict):

            raise RuntimeError(
                "Reality Defender returned an unexpected result."
            )

        status = str(result.get("status", "UNKNOWN")).upper()

        # Same manipulation-probability semantics confirmed
        # earlier for image/audio: "score" is always the
        # manipulation probability, never inverted based on
        # status. See realitydefender_service.py's docstring
        # from earlier work in this project for the full
        # reasoning if this needs revisiting.
        fake_probability = self._percentage(result.get("score", 0))

        real_probability = round(100.0 - fake_probability, 2)

        if status in {"MANIPULATED", "FAKE", "DEEPFAKE", "SYNTHETIC"}:

            prediction = "Fake"
            confidence = fake_probability

        elif status in {"AUTHENTIC", "REAL"}:

            prediction = "Real"
            confidence = real_probability

        else:

            prediction = "Unknown"
            confidence = 0.0

        findings = [
            f"Status: {status}",
            f"Confidence: {confidence:.2f}%",
            f"Manipulation Probability: {fake_probability:.2f}%",
        ]

        models = result.get("models", [])

        if isinstance(models, list):

            for model in models:

                if not isinstance(model, dict):
                    continue

                model_name = model.get("name", "Unknown")
                model_status = str(
                    model.get("status", "UNKNOWN")
                ).upper()
                model_score = model.get("score")

                if model_score is not None:

                    try:
                        model_pct = self._percentage(model_score)
                        findings.append(
                            f"{model_name}: {model_status} "
                            f"({model_pct:.2f}%)"
                        )
                    except (TypeError, ValueError):
                        findings.append(
                            f"{model_name}: {model_status}"
                        )

        processing_time_ms = round(
            (time.time() - start_time) * 1000, 2
        )

        print(
            f"[Reality Defender Video] {prediction}, "
            f"confidence={confidence:.2f}%, "
            f"{processing_time_ms:.2f}ms"
        )

        return {
            "prediction": prediction,
            "verdict": prediction.lower(),
            "confidence": confidence,
            "fake_probability": fake_probability,
            "real_probability": real_probability,
            "processing_time_ms": processing_time_ms,
            "detection_type": "video",
            "provider": "Reality Defender",
            "findings": findings,
            "status": status,
            "request_id": request_id,
            "models": models,
            "raw_result": result,
        }