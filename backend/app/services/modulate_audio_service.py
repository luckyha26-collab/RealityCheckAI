import os
import time
import asyncio
from typing import Any, Dict, List, Optional

import numpy as np
import requests
from dotenv import load_dotenv

from app.services.music_speech_classifier import MusicSpeechClassifier


load_dotenv()


class ModulateAudioDetector:
    """
    Modulate Velma-2 Synthetic Voice Detection.

    Uses Modulate's current batch API to detect AI-generated /
    synthetic speech in uploaded audio files.

    Current API:
        POST https://modulate-developer-apis.com/api/
        velma-2-synthetic-voice-detection-batch

    Authentication:
        X-API-Key: <MODULATE_API_KEY>

    Multipart field:
        upload_file
    """

    API_URL = (
        "https://modulate-developer-apis.com/api/"
        "velma-2-synthetic-voice-detection-batch"
    )

    REQUEST_TIMEOUT = 120

    VERDICT_LABELS = {
        "synthetic": "Synthetic (AI-generated)",
        "non-synthetic": "Non-synthetic (human)",
        "no-content": "No content",
        "no_content": "No content",
    }

    def __init__(self) -> None:
        self.api_key = os.getenv("MODULATE_API_KEY")

        if not self.api_key:
            raise ValueError(
                "MODULATE_API_KEY is missing from .env"
            )

        # Loaded lazily on first use — YAMNet takes a few
        # seconds to load, so this avoids slowing down app
        # startup for requests that never hit audio detection.
        self._music_classifier: Optional[MusicSpeechClassifier] = None

    def _get_music_classifier(self) -> MusicSpeechClassifier:

        if self._music_classifier is None:
            self._music_classifier = MusicSpeechClassifier()

        return self._music_classifier

    # =========================================================
    # HELPERS
    # =========================================================

    @staticmethod
    def _clamp_percentage(value: Any) -> float:
        """
        Convert a value to a safe 0-100 percentage.
        """
        try:
            value = float(value)
        except (TypeError, ValueError):
            value = 0.0

        return round(
            max(0.0, min(100.0, value)),
            2,
        )

    @staticmethod
    def _confidence_to_percentage(value: Any) -> float:
        """
        Modulate confidence is normally 0.0 - 1.0.

        Convert it to 0 - 100.
        """
        try:
            value = float(value)
        except (TypeError, ValueError):
            return 0.0

        # Already percentage
        if value > 1.0:
            return round(
                max(0.0, min(100.0, value)),
                2,
            )

        return round(
            max(0.0, min(1.0, value)) * 100.0,
            2,
        )

    @staticmethod
    def _normalize_verdict(verdict: Any) -> str:
        """
        Normalize Modulate verdict values.
        """
        if verdict is None:
            return "unknown"

        return str(verdict).strip().lower()

    # =========================================================
    # PUBLIC ANALYZE METHOD
    # =========================================================

    async def analyze(self, audio_path: str) -> Dict[str, Any]:
        """
        Async wrapper used by deepfake.py.

        Existing call:
            await audio_detector.analyze(filepath)
        """

        return await asyncio.to_thread(
            self._analyze_sync,
            audio_path,
        )

    # =========================================================
    # SYNCHRONOUS API CALL
    # =========================================================

    def _analyze_sync(
        self,
        audio_path: str,
    ) -> Dict[str, Any]:

        start_time = time.time()

        # -----------------------------------------------------
        # Validate path
        # -----------------------------------------------------

        if not audio_path:
            raise ValueError(
                "Audio path is empty."
            )

        if not os.path.exists(audio_path):
            raise FileNotFoundError(
                f"Audio file not found: {audio_path}"
            )

        # -----------------------------------------------------
        # API request
        # -----------------------------------------------------

        try:

            print()
            print("=" * 70)
            print("===== MODULATE VELMA-2 AUDIO DETECTION =====")
            print(f"API URL: {self.API_URL}")
            print(f"Audio file: {audio_path}")
            print("=" * 70)

            headers = {
                "X-API-Key": self.api_key,
            }

            with open(
                audio_path,
                "rb",
            ) as audio_file:

                files = {
                    "upload_file": audio_file,
                }

                print(
                    "[MODULATE] Sending audio to Velma-2...",
                    flush=True,
                )

                response = requests.post(
                    self.API_URL,
                    headers=headers,
                    files=files,
                    timeout=self.REQUEST_TIMEOUT,
                )

            print(
                f"[MODULATE] HTTP Status: "
                f"{response.status_code}",
                flush=True,
            )

        # -----------------------------------------------------
        # Connection / timeout errors
        # -----------------------------------------------------

        except requests.exceptions.Timeout as exc:

            raise RuntimeError(
                "Modulate request timed out. "
                "Please try a shorter audio file."
            ) from exc

        except requests.exceptions.ConnectionError as exc:

            raise RuntimeError(
                "Unable to connect to Modulate. "
                "Check your internet connection, DNS, "
                "firewall, and Modulate API availability."
            ) from exc

        except requests.exceptions.RequestException as exc:

            raise RuntimeError(
                f"Modulate request failed: {str(exc)}"
            ) from exc

        # -----------------------------------------------------
        # HTTP errors
        # -----------------------------------------------------

        if response.status_code != 200:

            error_text = response.text[:2000]

            print(
                "[MODULATE] API ERROR:",
                error_text,
                flush=True,
            )

            if response.status_code == 401:
                raise RuntimeError(
                    "Modulate authentication failed. "
                    "Check MODULATE_API_KEY."
                )

            if response.status_code == 403:
                raise RuntimeError(
                    "Modulate rejected the request. "
                    "Check your API key and account access."
                )

            if response.status_code == 400:
                raise RuntimeError(
                    "Modulate rejected the audio file. "
                    f"Details: {error_text}"
                )

            if response.status_code == 422:
                raise RuntimeError(
                    "Modulate could not process the audio "
                    f"format/content. Details: {error_text}"
                )

            raise RuntimeError(
                f"Modulate HTTP error "
                f"{response.status_code}: "
                f"{error_text}"
            )

        # -----------------------------------------------------
        # Parse JSON
        # -----------------------------------------------------

        try:

            result = response.json()

        except ValueError as exc:

            raise RuntimeError(
                "Modulate returned an invalid JSON response."
            ) from exc

        print()
        print("=" * 70)
        print("===== MODULATE RAW RESPONSE =====")
        print(result)
        print("=" * 70)
        print()

        # -----------------------------------------------------
        # Validate response
        # -----------------------------------------------------

        if not isinstance(result, dict):

            raise RuntimeError(
                "Modulate returned an unexpected response."
            )

        frames = result.get("frames")

        if not isinstance(frames, list):

            raise RuntimeError(
                "Modulate response does not contain "
                "a valid 'frames' array."
            )

        if len(frames) == 0:

            raise RuntimeError(
                "Modulate returned no detection frames."
            )

        # =====================================================
        # PROCESS FRAMES
        # =====================================================

        synthetic_scores: List[float] = []
        human_scores: List[float] = []

        synthetic_count = 0
        human_count = 0
        no_content_count = 0

        normalized_frames = []

        # -----------------------------------------------------
        # MUSIC/SPEECH/SINGING CLASSIFICATION (per frame)
        #
        # Modulate's model is trained on spoken conversation.
        # Testing showed it produces unreliable, close-to-50/50
        # verdicts on singing. Rather than trust every frame's
        # verdict equally, each frame's audio segment is
        # classified by YAMNet first:
        #
        #   - "speech"    -> full weight, trusted normally
        #   - "singing"   -> reduced weight (a voice is present,
        #                    but this is exactly the case that
        #                    confuses the deepfake model)
        #   - "music"     -> excluded entirely (no voice signal
        #                    worth judging — treated like
        #                    no-content)
        #   - "uncertain" -> reduced weight, same reasoning as
        #                    singing
        #
        # If this classification fails for any reason (missing
        # dependencies, YAMNet load failure, etc.), detection
        # degrades gracefully: every frame falls back to full
        # weight, exactly like before this feature existed,
        # rather than crashing audio analysis entirely.
        # -----------------------------------------------------

        SINGING_WEIGHT_MULTIPLIER = 0.5
        UNCERTAIN_WEIGHT_MULTIPLIER = 0.7

        content_classifications: Dict[int, Dict[str, Any]] = {}

        music_classification_enabled = True

        try:

            import librosa

            print(
                "[MODULATE] Loading full waveform for "
                "music/speech classification (16kHz mono)..."
            )

            waveform, _sr = librosa.load(
                audio_path, sr=16000, mono=True
            )

            classifier = self._get_music_classifier()

            for i, frame in enumerate(frames):

                if not isinstance(frame, dict):
                    continue

                start_ms = frame.get("start_time_ms", 0)
                end_ms = frame.get("end_time_ms", 0)

                start_sample = int(start_ms / 1000 * 16000)
                end_sample = int(end_ms / 1000 * 16000)

                segment = waveform[start_sample:end_sample]

                content_classifications[i] = (
                    classifier.classify_waveform(segment)
                )

            print(
                "[MODULATE] Music/speech classification "
                f"complete for {len(content_classifications)} "
                "frames."
            )

        except Exception as e:

            music_classification_enabled = False

            print(
                "[MODULATE] WARNING: music/speech "
                "classification unavailable, falling back to "
                f"treating all frames at full weight. Reason: {e}"
            )

            if e.__cause__ is not None:

                print(
                    f"[MODULATE] Underlying cause: {e.__cause__!r}"
                )

        for i, frame in enumerate(frames):

            if not isinstance(frame, dict):
                continue

            verdict = self._normalize_verdict(
                frame.get("verdict")
            )

            confidence = self._confidence_to_percentage(
                frame.get("confidence")
            )

            start_ms = frame.get(
                "start_time_ms",
                0,
            )

            end_ms = frame.get(
                "end_time_ms",
                0,
            )

            # ---------------------------------------------
            # CONTENT TYPE (music/speech/singing/uncertain)
            # ---------------------------------------------

            content_info = content_classifications.get(i)

            content_type = (
                content_info["content_type"]
                if content_info
                else "unknown"
            )

            weight_multiplier = 1.0

            if content_type == "music":

                # Pure instrumental — no voice worth judging.
                # Treated the same as "no-content" regardless
                # of what Modulate's verdict says.
                no_content_count += 1

                normalized_frames.append({
                    "start_time_ms": start_ms,
                    "end_time_ms": end_ms,
                    "verdict": "no-content",
                    "label": (
                        "No content (instrumental music "
                        "detected, excluded from voice "
                        "analysis)"
                    ),
                    "confidence": round(confidence / 100.0, 4),
                    "confidence_percentage": confidence,
                    "content_type": content_type,
                    "content_classification": content_info,
                })

                continue

            if content_type == "singing":
                weight_multiplier = SINGING_WEIGHT_MULTIPLIER

            elif content_type == "uncertain":
                weight_multiplier = UNCERTAIN_WEIGHT_MULTIPLIER

            weighted_confidence = confidence * weight_multiplier

            # ---------------------------------------------
            # Synthetic
            # ---------------------------------------------

            if verdict == "synthetic":

                synthetic_count += 1
                synthetic_scores.append(
                    weighted_confidence
                )

            # ---------------------------------------------
            # Human / non-synthetic
            # ---------------------------------------------

            elif verdict in {
                "non-synthetic",
                "non_synthetic",
            }:

                human_count += 1
                human_scores.append(
                    weighted_confidence
                )

            # ---------------------------------------------
            # No content
            # ---------------------------------------------

            elif verdict in {
                "no-content",
                "no_content",
            }:

                no_content_count += 1

            normalized_frames.append(
                {
                    "start_time_ms": start_ms,
                    "end_time_ms": end_ms,
                    "verdict": verdict,
                    "content_type": content_type,
                    "content_classification": content_info,
                    "label": self.VERDICT_LABELS.get(
                        verdict,
                        verdict,
                    ),
                    "confidence": round(
                        confidence / 100.0,
                        4,
                    ),
                    "confidence_percentage": confidence,
                }
            )

        # =====================================================
        # OVERALL CLASSIFICATION
        #
        # IMPORTANT — this replaces a naive majority-count rule
        # (whichever verdict had more frames won, regardless of
        # how close the split was or how weak the confidences
        # were). That rule called a 9-synthetic-vs-8-human split
        # on a real song "Fake" with high displayed confidence,
        # even though most of those frames were 0.6-0.9 —
        # borderline, not decisive — and singing/autotune is
        # known to confuse voice-deepfake detectors trained on
        # spoken conversation. See module docstring additions
        # below for the full reasoning.
        #
        # Two changes:
        #
        # 1. WEIGHTED, NOT COUNTED: each frame contributes its
        #    confidence (how far from a 50/50 guess it actually
        #    was), not just "+1 to whichever side". A frame at
        #    0.95 counts far more than one at 0.55.
        #
        # 2. MARGIN REQUIRED: the winning side must clear
        #    DECISION_MARGIN of the total weighted signal to
        #    produce a confident Fake/Real verdict. A near-even
        #    split (like 9 vs 8) now correctly produces
        #    "Suspicious" instead of a falsely confident binary
        #    call — which is the honest answer for a case this
        #    close, especially on non-speech-heavy audio like
        #    music.
        # =====================================================

        # How much of the weighted signal the winning side must
        # hold to be called Fake/Real outright. 0.65 means the
        # winning side needs at least a 65/35 split of weighted
        # evidence — tune this against a labeled test set if you
        # build one.
        DECISION_MARGIN = 0.65

        analyzed_frames = (
            synthetic_count
            + human_count
        )

        if analyzed_frames == 0:

            prediction = "No Content"
            fake_probability = 0.0
            real_probability = 0.0
            confidence = 0.0
            synthetic_ratio = 0.0
            human_ratio = 0.0

        else:

            # -------------------------------------------------
            # Frame ratio (kept for findings/reporting — no
            # longer what decides the verdict on its own)
            # -------------------------------------------------

            synthetic_ratio = (
                synthetic_count
                / analyzed_frames
            )

            human_ratio = (
                human_count
                / analyzed_frames
            )

            # -------------------------------------------------
            # Average confidence (per side, for findings/UI)
            # -------------------------------------------------

            average_synthetic_confidence = (
                sum(synthetic_scores)
                / len(synthetic_scores)
                if synthetic_scores
                else 0.0
            )

            average_human_confidence = (
                sum(human_scores)
                / len(human_scores)
                if human_scores
                else 0.0
            )

            # -------------------------------------------------
            # WEIGHTED EVIDENCE
            #
            # Each frame's confidence (already 0-100) is summed
            # per side. This is what actually decides the
            # verdict — a handful of 0.9+ frames should outweigh
            # a larger number of barely-over-0.5 frames, which
            # a pure count could never express.
            # -------------------------------------------------

            synthetic_weight = sum(synthetic_scores)
            human_weight = sum(human_scores)
            total_weight = synthetic_weight + human_weight

            if total_weight <= 0:

                synthetic_share = 0.5
                human_share = 0.5

            else:

                synthetic_share = (
                    synthetic_weight / total_weight
                )
                human_share = (
                    human_weight / total_weight
                )

            # -------------------------------------------------
            # Probability estimation
            #
            # This is a normalized application-level summary
            # based on Modulate's frame verdicts, now weighted
            # by confidence rather than raw frame counts. It is
            # NOT presented as a separate Modulate probability
            # score.
            # -------------------------------------------------

            fake_probability = synthetic_share * 100.0
            real_probability = human_share * 100.0

            # ---------------------------------------------
            # Determine overall prediction — margin required
            # ---------------------------------------------

            if synthetic_share >= DECISION_MARGIN:

                prediction = "Fake"
                confidence = fake_probability

            elif human_share >= DECISION_MARGIN:

                prediction = "Real"
                confidence = real_probability

            else:

                # Neither side cleared the margin — this is a
                # genuinely close/ambiguous call. Don't force a
                # binary answer that overstates certainty.
                prediction = "Suspicious"
                confidence = max(
                    fake_probability, real_probability
                )

        # =====================================================
        # PROCESSING TIME
        # =====================================================

        processing_time_ms = round(
            (time.time() - start_time) * 1000,
            2,
        )

        fake_probability = self._clamp_percentage(
            fake_probability
        )

        real_probability = self._clamp_percentage(
            real_probability
        )

        confidence = self._clamp_percentage(
            confidence
        )

        # =====================================================
        # FINDINGS
        # =====================================================

        findings = []

        if music_classification_enabled:

            music_frame_count = sum(
                1
                for info in content_classifications.values()
                if info.get("content_type") == "music"
            )

            singing_frame_count = sum(
                1
                for info in content_classifications.values()
                if info.get("content_type") == "singing"
            )

            findings.append(
                "Music/speech classification: enabled "
                f"({music_frame_count} instrumental frame(s) "
                "excluded, "
                f"{singing_frame_count} singing frame(s) "
                "weighted down)"
            )

        else:

            findings.append(
                "Music/speech classification: unavailable this "
                "run (missing dependencies or classifier error) "
                "— all frames scored at full weight, same as "
                "before this feature existed."
            )

        findings.append(
            f"Total Detection Frames: {len(frames)}"
        )

        findings.append(
            f"Synthetic Frames: {synthetic_count}"
        )

        findings.append(
            f"Non-Synthetic Frames: {human_count}"
        )

        if no_content_count > 0:

            findings.append(
                f"No-Content Frames: "
                f"{no_content_count}"
            )

        findings.append(
            f"Synthetic Frame Ratio (by count): "
            f"{self._clamp_percentage(synthetic_ratio * 100.0):.2f}%"
        )

        findings.append(
            f"Non-Synthetic Frame Ratio (by count): "
            f"{self._clamp_percentage(human_ratio * 100.0):.2f}%"
        )

        findings.append(
            f"Synthetic Weighted Share: "
            f"{fake_probability:.2f}%"
        )

        findings.append(
            f"Non-Synthetic Weighted Share: "
            f"{real_probability:.2f}%"
        )

        if prediction == "Suspicious":

            findings.append(
                "Neither verdict reached the "
                f"{DECISION_MARGIN * 100:.0f}% confidence "
                "margin required for a decisive call — this "
                "is a genuinely close/ambiguous result, not a "
                "confident detection either way."
            )

            findings.append(
                "Note: singing, autotune, and heavy studio "
                "production can resemble synthetic-voice "
                "signals to detectors trained mainly on "
                "spoken conversation. If this file contains "
                "music/singing, treat this result with extra "
                "caution rather than as a firm verdict."
            )

        findings.append(
            f"Final Classification: {prediction}"
        )

        findings.append(
            f"Detection Confidence: "
            f"{confidence:.2f}%"
        )

        # =====================================================
        # CONSOLE OUTPUT
        # =====================================================

        print()
        print("=" * 70)
        print("===== MODULATE ANALYSIS COMPLETE =====")
        print(
            f"Frames               : {len(frames)}"
        )
        print(
            f"Synthetic Frames     : {synthetic_count}"
        )
        print(
            f"Non-Synthetic Frames : {human_count}"
        )
        print(
            f"Fake Probability     : "
            f"{fake_probability:.2f}%"
        )
        print(
            f"Real Probability     : "
            f"{real_probability:.2f}%"
        )
        print(
            f"Prediction           : {prediction}"
        )
        print(
            f"Confidence           : "
            f"{confidence:.2f}%"
        )
        print(
            f"Processing Time      : "
            f"{processing_time_ms:.2f} ms"
        )
        print("=" * 70)
        print()

        # =====================================================
        # FINAL RESPONSE
        # =====================================================

        return {
            "prediction": prediction,

            "verdict": prediction.lower(),

            "confidence": confidence,

            "fake_probability": fake_probability,

            "real_probability": real_probability,

            "processing_time_ms": processing_time_ms,

            "detection_type": "audio",

            "provider": "Modulate (Velma-2)",

            "findings": findings,

            "frames": normalized_frames,

            "duration_ms": result.get(
                "duration_ms"
            ),

            "filename": result.get(
                "filename"
            ),

            "raw_result": result,
        }