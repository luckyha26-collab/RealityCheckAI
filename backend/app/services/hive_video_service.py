import os
import json
import base64
import mimetypes
import traceback
from typing import Any, Dict, List, Optional

import requests
from dotenv import load_dotenv


load_dotenv()


class HiveVideoDetector:
    """
    Hive AI video deepfake detector — reuses the exact same
    endpoint, account, and API key as HiveImageDetector
    (confirmed by Hive's own docs to support image AND video
    through one endpoint), so there's no new provider risk:
    same auth, same request shape, same JSON-over-base64
    approach that's already proven to work for images (no
    file_url/hosting problem, unlike every other provider hit
    this session).

    THE ONE REAL DIFFERENCE — READ BEFORE TRUSTING THIS:

    Per Hive's docs: "For videos, Hive splits the input into
    frames and returns timestamped predictions per frame."
    That means the response likely contains MULTIPLE sets of
    classes (one per analyzed frame), not one. If the same
    overwrite-based aggregation from HiveImageDetector were
    reused as-is, only the LAST frame's scores would survive —
    silently discarding every other frame, which defeats the
    entire point of frame-by-frame video analysis (a deepfake
    might only affect a few seconds of a clip).

    This version aggregates each class's score as the MAXIMUM
    across all frames instead — i.e., if any single frame shows
    a strong deepfake signal, the whole video is flagged. It
    also tracks WHICH frame/timestamp produced that maximum, so
    findings can say something like "deepfake signal detected
    at frame 3 (t=1.2s)" instead of a single flat number.

    VERIFY BEFORE TRUSTING IN PRODUCTION: the exact shape of a
    video response (field names for frame index / timestamp)
    was not directly confirmed against live Hive output at the
    time this was written — only the general "output is a list,
    each item has classes" structure (same as images) was
    documented. The full raw response is always printed. If a
    real test shows timestamps under a different key than
    "time"/"timestamp"/"frame_index", update
    `_extract_frame_marker()` below — everything else should
    keep working regardless.

    ALSO WORTH KNOWING: this sends the whole video as base64
    inside a JSON body. That's what already works for images,
    but video files are much larger — a several-minute clip
    could hit request size or timeout limits that a single
    image never would. If large videos start failing here,
    that's the first thing to suspect (test with a short clip
    first, as you already have with sample.mp4).
    """

    # =========================================================
    # CONFIGURATION — identical endpoint/account to images
    # =========================================================

    API_URL = (
        "https://api.thehive.ai/api/v3/"
        "hive/ai-generated-and-deepfake-content-detection"
    )

    AI_GENERATED_CLASS = "ai_generated"
    NOT_AI_GENERATED_CLASS = "not_ai_generated"
    DEEPFAKE_CLASS = "deepfake"

    GENERATOR_CLASSES = {
        "sora", "pika", "haiper", "kling", "luma", "hedra",
        "runway", "hailuo", "mochi", "flux", "hallo", "hunyuan",
        "recraft", "leonardo", "luminagpt", "liveportrait",
        "mcnet", "pyramidflows", "sadtalker", "aniportrait",
        "cogvideos", "makeittalk", "sdxlinpaint",
        "stablediffusioninpaint", "other_image_generators",
        "bingimagecreator", "adobefirefly", "lcm", "dalle",
        "pixart", "glide", "stablediffusion", "imagen", "amused",
        "stablecascade", "midjourney", "deepfloyd", "gan",
        "stablediffusionxl", "vqdiffusion", "kandinsky",
        "wuerstchen", "titan", "ideogram", "sana", "emu3",
        "omnigen", "cosmos", "dmd2", "flashvideo", "janus",
        "switti", "transpixar", "4o", "grok", "wan", "infinity",
        "veo3", "imagen4", "krea", "moonvalley", "higgsfield",
        "gemini", "reve", "heygen", "sora2", "seedream",
        "seedance", "grokimagine", "gemini3", "mai", "lucid",
        "sanavideo", "flux2", "qwen", "zimage", "viduq2", "bria",
        "blip3o", "pixverse", "ovis", "longcat", "cogview",
        "bagel", "ray3", "gptimage1_5", "hidream", "steadydancer",
        "ltx", "personalive", "dreamid", "scail", "meta", "vibe",
        "imagineart", "seedance2", "ernie", "gptimage2",
        "happyhorse", "minimax", "flux3",
    }

    AI_GENERATED_THRESHOLD = 0.50
    DEEPFAKE_THRESHOLD = 0.50
    GENERATOR_THRESHOLD = 0.50

    def __init__(self):

        self.api_key = os.getenv("HIVE_API_KEY")

        if not self.api_key:
            raise ValueError(
                "HIVE_API_KEY is missing from .env"
            )

        self.session = requests.Session()

        self.session.headers.update({
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        })

    # =========================================================
    # PUBLIC ANALYZE
    # =========================================================

    async def analyze(self, file_path: str) -> Dict[str, Any]:

        print("=" * 70)
        print("HIVE AI VIDEO ANALYSIS")
        print("=" * 70)
        print(f"File: {file_path}")

        if not os.path.isfile(file_path):
            raise FileNotFoundError(
                f"File not found: {file_path}"
            )

        try:

            file_size = os.path.getsize(file_path)

            print(f"File size: {file_size:,} bytes")

            if file_size > 20 * 1024 * 1024:

                print(
                    "WARNING: file is larger than 20MB. "
                    "Base64-in-JSON uploads can hit request "
                    "size/timeout limits for large videos — "
                    "if this call fails or times out, that's "
                    "the first thing to suspect (see class "
                    "docstring)."
                )

            mime_type, _ = mimetypes.guess_type(file_path)

            if not mime_type:
                mime_type = "video/mp4"

            print(f"MIME type: {mime_type}")

            with open(file_path, "rb") as f:
                file_bytes = f.read()

            encoded = base64.b64encode(file_bytes).decode("utf-8")

            media_base64 = f"data:{mime_type};base64,{encoded}"

            payload = {
                "media_metadata": True,
                "input": [
                    {"media_base64": media_base64}
                ],
            }

            print("Sending video to Hive...")

            response = self.session.post(
                self.API_URL,
                json=payload,
                timeout=300,  # video processing takes longer
            )

            print(f"Hive status code: {response.status_code}")

            if response.status_code >= 400:

                print("Hive error response:")
                print(response.text)

                response.raise_for_status()

            hive_result = response.json()

            print("Hive raw response:")
            print(json.dumps(hive_result, indent=2))

            result = self._format_result(hive_result)

            print("=" * 70)
            print("HIVE VIDEO FINAL RESULT")
            print("=" * 70)
            print(f"Prediction: {result['prediction']}")
            print(f"Confidence: {result['confidence']}%")
            print(f"Fake probability: {result['fake_probability']}%")
            print(f"Real probability: {result['real_probability']}%")
            print(
                f"Frames analyzed: "
                f"{result.get('frames_analyzed', 'unknown')}"
            )

            return result

        except Exception as e:

            print("=" * 70)
            print("HIVE VIDEO ANALYSIS ERROR")
            print("=" * 70)
            print(f"Error type: {type(e).__name__}")
            print(f"Error: {str(e)}")

            traceback.print_exc()

            raise

    # =========================================================
    # EXTRACT PER-FRAME CLASS DATA
    #
    # Returns a list of (frame_marker, classes_list) so scores
    # can be aggregated as a MAX across frames, and so we know
    # which frame produced the strongest signal.
    # =========================================================

    @staticmethod
    def _extract_frame_marker(
        output_item: Dict[str, Any],
        index: int,
    ) -> str:

        for key in ("time", "timestamp", "frame_index", "frame"):

            if key in output_item:
                return f"{key}={output_item[key]}"

        return f"frame #{index}"

    def _extract_frames(
        self,
        hive_result: Dict[str, Any],
    ) -> List[Dict[str, Any]]:

        output = hive_result.get("output", [])

        if not isinstance(output, list):
            return []

        frames = []

        for index, output_item in enumerate(output):

            if not isinstance(output_item, dict):
                continue

            classes = output_item.get("classes", [])

            if not isinstance(classes, list):
                continue

            frames.append({
                "marker": self._extract_frame_marker(
                    output_item, index
                ),
                "classes": [
                    c for c in classes if isinstance(c, dict)
                ],
            })

        return frames

    # =========================================================
    # FORMAT RESULT
    # =========================================================

    def _format_result(
        self,
        hive_result: Dict[str, Any],
    ) -> Dict[str, Any]:

        frames = self._extract_frames(hive_result)

        # -----------------------------------------------------
        # AGGREGATE: max score per class across ALL frames,
        # tracking which frame produced that max.
        # -----------------------------------------------------

        class_scores: Dict[str, float] = {}
        class_score_frame: Dict[str, str] = {}

        for frame in frames:

            for item in frame["classes"]:

                name = str(item.get("class", "")).lower().strip()

                if not name:
                    continue

                try:
                    value = float(item.get("value", 0))
                except (TypeError, ValueError):
                    value = 0.0

                if value > class_scores.get(name, -1.0):

                    class_scores[name] = value
                    class_score_frame[name] = frame["marker"]

        ai_generated_score = class_scores.get("ai_generated", 0.0)
        not_ai_generated_score = class_scores.get(
            "not_ai_generated", 0.0
        )
        deepfake_score = class_scores.get("deepfake", 0.0)

        generator_scores = {
            g: class_scores.get(g, 0.0)
            for g in self.GENERATOR_CLASSES
            if class_scores.get(g, 0.0) > 0
        }

        generator = None
        generator_score = 0.0

        if generator_scores:
            generator, generator_score = max(
                generator_scores.items(), key=lambda x: x[1]
            )

        fake_score = max(
            ai_generated_score, deepfake_score, generator_score
        )

        real_score = max(0.0, min(1.0, 1.0 - fake_score))

        ai_generated = (
            ai_generated_score >= self.AI_GENERATED_THRESHOLD
        )
        deepfake_detected = (
            deepfake_score >= self.DEEPFAKE_THRESHOLD
        )
        generator_detected = (
            generator_score >= self.GENERATOR_THRESHOLD
        )

        if deepfake_detected:
            prediction = "fake"
            detection_category = "deepfake"
        elif ai_generated:
            prediction = "fake"
            detection_category = "ai_generated"
        elif generator_detected:
            prediction = "fake"
            detection_category = "generator_detected"
        elif not_ai_generated_score >= self.AI_GENERATED_THRESHOLD:
            prediction = "real"
            detection_category = "authentic"
        else:
            prediction = "suspicious"
            detection_category = "inconclusive"

        fake_probability = round(fake_score * 100, 2)
        real_probability = round(real_score * 100, 2)
        ai_generated_probability = round(
            ai_generated_score * 100, 2
        )
        deepfake_probability = round(deepfake_score * 100, 2)
        generator_probability = round(generator_score * 100, 2)

        if prediction == "fake":
            confidence = fake_probability
        elif prediction == "real":
            confidence = real_probability
        else:
            confidence = round(
                max(fake_probability, real_probability), 2
            )

        findings: List[str] = [
            "Provider: Hive AI",
            "Detection Model: AI-Generated and Deepfake "
            "Content Detection (video, frame-aggregated)",
            f"Frames analyzed: {len(frames)}",
            f"AI-generated probability (max across frames): "
            f"{ai_generated_probability:.2f}%"
            + (
                f" [{class_score_frame.get('ai_generated', '')}]"
                if "ai_generated" in class_score_frame
                else ""
            ),
            f"Deepfake probability (max across frames): "
            f"{deepfake_probability:.2f}%"
            + (
                f" [{class_score_frame.get('deepfake', '')}]"
                if "deepfake" in class_score_frame
                else ""
            ),
        ]

        if generator:
            findings.append(
                f"Strongest generator signal: {generator} "
                f"({generator_probability:.2f}%) at "
                f"{class_score_frame.get(generator, 'unknown frame')}"
            )

        if deepfake_detected:
            findings.append(
                "Hive detected strong evidence of deepfake "
                "content in at least one frame."
            )

        if ai_generated:
            findings.append(
                "Hive detected strong evidence of AI-generated "
                "content in at least one frame."
            )

        if prediction == "real":
            findings.append(
                "No frame showed strong AI-generation or "
                "deepfake signals."
            )

        if prediction == "suspicious":
            findings.append(
                "Signals across frames were not strong enough "
                "for a confident real or fake classification."
            )

        if prediction == "fake":

            if detection_category == "deepfake":
                recommendation = (
                    "At least one frame shows strong deepfake "
                    "indicators. Treat this video as fake and "
                    "verify the original source."
                )
            elif detection_category == "ai_generated":
                recommendation = (
                    "At least one frame shows strong AI-generated "
                    "content indicators. Treat this video as fake "
                    "and verify the original source."
                )
            else:
                recommendation = (
                    "At least one frame shows indicators of "
                    "AI-generated or synthetic content. Treat "
                    "this video as fake and verify the original "
                    "source."
                )

        elif prediction == "real":
            recommendation = (
                "No frame showed strong indicators of "
                "AI-generated or deepfake content. This does "
                "not constitute forensic proof the video is "
                "authentic."
            )

        else:
            recommendation = (
                "Hive could not classify this video with "
                "sufficient certainty across its frames. "
                "Additional verification is recommended."
            )

        return {

            "prediction": prediction,
            "verdict": prediction,
            "confidence": confidence,
            "fake_probability": fake_probability,
            "real_probability": real_probability,

            "ai_generated": ai_generated,
            "ai_generated_probability": ai_generated_probability,
            "deepfake_detected": deepfake_detected,
            "deepfake_probability": deepfake_probability,
            "generator_detected": generator_detected,
            "generator": generator,
            "generator_probability": generator_probability,

            "detection_category": detection_category,
            "frames_analyzed": len(frames),

            "findings": findings,
            "recommendation": recommendation,
            "detection_type": "video",
            "provider": "Hive AI",

            "model": hive_result.get("model"),
            "version": hive_result.get("version"),
            "task_id": hive_result.get("task_id"),

            "score": fake_score,
            "ai_generated_score": ai_generated_score,
            "not_ai_generated_score": not_ai_generated_score,
            "deepfake_score": deepfake_score,

            "raw_result": hive_result,
        }