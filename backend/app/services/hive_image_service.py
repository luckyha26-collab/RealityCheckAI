import os
import json
import base64
import mimetypes
import traceback
from typing import Any, Dict, List, Optional

import requests
from dotenv import load_dotenv


load_dotenv()


class HiveImageDetector:

    # =========================================================
    # CONFIGURATION
    # =========================================================

    API_URL = (
        "https://api.thehive.ai/api/v3/"
        "hive/ai-generated-and-deepfake-content-detection"
    )

    # ---------------------------------------------------------
    # Main classification classes returned by Hive
    # ---------------------------------------------------------

    AI_GENERATED_CLASS = "ai_generated"
    NOT_AI_GENERATED_CLASS = "not_ai_generated"

    DEEPFAKE_CLASS = "deepfake"

    INCONCLUSIVE_CLASSES = {
        "inconclusive",
        "inconclusive_video",
    }

    # ---------------------------------------------------------
    # Known generator classes from Hive
    # ---------------------------------------------------------

    GENERATOR_CLASSES = {
        "sora",
        "pika",
        "haiper",
        "kling",
        "luma",
        "hedra",
        "runway",
        "hailuo",
        "mochi",
        "flux",
        "hallo",
        "hunyuan",
        "recraft",
        "leonardo",
        "luminagpt",
        "liveportrait",
        "mcnet",
        "pyramidflows",
        "sadtalker",
        "aniportrait",
        "cogvideos",
        "makeittalk",
        "sdxlinpaint",
        "stablediffusioninpaint",
        "other_image_generators",
        "bingimagecreator",
        "adobefirefly",
        "lcm",
        "dalle",
        "pixart",
        "glide",
        "stablediffusion",
        "imagen",
        "amused",
        "stablecascade",
        "midjourney",
        "deepfloyd",
        "gan",
        "stablediffusionxl",
        "vqdiffusion",
        "kandinsky",
        "wuerstchen",
        "titan",
        "ideogram",
        "sana",
        "emu3",
        "omnigen",
        "cosmos",
        "dmd2",
        "flashvideo",
        "janus",
        "switti",
        "transpixar",
        "4o",
        "grok",
        "wan",
        "infinity",
        "veo3",
        "imagen4",
        "krea",
        "moonvalley",
        "higgsfield",
        "gemini",
        "reve",
        "heygen",
        "sora2",
        "seedream",
        "seedance",
        "grokimagine",
        "gemini3",
        "mai",
        "lucid",
        "sanavideo",
        "flux2",
        "qwen",
        "zimage",
        "viduq2",
        "bria",
        "blip3o",
        "pixverse",
        "ovis",
        "longcat",
        "cogview",
        "bagel",
        "ray3",
        "gptimage1_5",
        "hidream",
        "steadydancer",
        "ltx",
        "personalive",
        "dreamid",
        "scail",
        "meta",
        "vibe",
        "imagineart",
        "seedance2",
        "ernie",
        "gptimage2",
        "happyhorse",
        "minimax",
        "flux3",
    }

    # =========================================================
    # THRESHOLDS
    # =========================================================

    # Hive returns values between 0 and 1.
    #
    # Example:
    #
    # 0.9721 -> 97.21%
    #
    # We use a lower threshold for detection because the user
    # wants AI-generated/manipulated/deepfake content classified
    # as fake.
    #
    # You can adjust this later after testing a larger dataset.

    AI_GENERATED_THRESHOLD = 0.50

    DEEPFAKE_THRESHOLD = 0.50

    GENERATOR_THRESHOLD = 0.50

    # =========================================================
    # INIT
    # =========================================================

    def __init__(self):

        self.api_key = os.getenv(
            "HIVE_API_KEY"
        )

        if not self.api_key:

            raise ValueError(
                "HIVE_API_KEY is missing from .env"
            )

        self.session = requests.Session()

        self.session.headers.update({

            "Authorization": (
                f"Bearer {self.api_key}"
            ),

            "Content-Type": (
                "application/json"
            ),

        })

    # =========================================================
    # PUBLIC ANALYZE
    # =========================================================

    async def analyze(
        self,
        file_path: str,
    ) -> Dict[str, Any]:

        print("=" * 70)

        print(
            "HIVE AI IMAGE ANALYSIS"
        )

        print("=" * 70)

        print(
            f"File: {file_path}"
        )

        # -----------------------------------------------------
        # Validate file
        # -----------------------------------------------------

        if not os.path.isfile(file_path):

            raise FileNotFoundError(
                f"File not found: {file_path}"
            )

        try:

            file_size = os.path.getsize(
                file_path
            )

            print(
                f"File size: "
                f"{file_size:,} bytes"
            )

            # -------------------------------------------------
            # MIME
            # -------------------------------------------------

            mime_type, _ = mimetypes.guess_type(
                file_path
            )

            if not mime_type:

                mime_type = "image/jpeg"

            print(
                f"MIME type: {mime_type}"
            )

            # -------------------------------------------------
            # READ IMAGE
            # -------------------------------------------------

            with open(
                file_path,
                "rb",
            ) as f:

                file_bytes = f.read()

            # -------------------------------------------------
            # BASE64
            # -------------------------------------------------

            encoded = base64.b64encode(
                file_bytes
            ).decode("utf-8")

            media_base64 = (
                f"data:{mime_type};base64,{encoded}"
            )

            # -------------------------------------------------
            # PAYLOAD
            # -------------------------------------------------

            payload = {

                "media_metadata": True,

                "input": [

                    {
                        "media_base64":
                            media_base64
                    }

                ],

            }

            print(
                "Sending image to Hive..."
            )

            # -------------------------------------------------
            # REQUEST
            # -------------------------------------------------

            response = self.session.post(

                self.API_URL,

                json=payload,

                timeout=120,

            )

            print(
                f"Hive status code: "
                f"{response.status_code}"
            )

            # -------------------------------------------------
            # Error handling
            # -------------------------------------------------

            if response.status_code >= 400:

                print(
                    "Hive error response:"
                )

                print(
                    response.text
                )

                response.raise_for_status()

            # -------------------------------------------------
            # JSON
            # -------------------------------------------------

            hive_result = response.json()

            print(
                "Hive raw response:"
            )

            print(
                json.dumps(
                    hive_result,
                    indent=2,
                )
            )

            # -------------------------------------------------
            # FORMAT
            # -------------------------------------------------

            result = self._format_result(
                hive_result
            )

            print("=" * 70)

            print(
                "HIVE FINAL RESULT"
            )

            print("=" * 70)

            print(
                f"Prediction: "
                f"{result['prediction']}"
            )

            print(
                f"Confidence: "
                f"{result['confidence']}%"
            )

            print(
                f"Fake probability: "
                f"{result['fake_probability']}%"
            )

            print(
                f"Real probability: "
                f"{result['real_probability']}%"
            )

            print(
                f"AI generated: "
                f"{result['ai_generated_probability']}%"
            )

            print(
                f"Deepfake: "
                f"{result['deepfake_probability']}%"
            )

            if result.get(
                "generator"
            ):

                print(
                    f"Generator: "
                    f"{result['generator']}"
                )

            return result

        except Exception as e:

            print("=" * 70)

            print(
                "HIVE IMAGE ANALYSIS ERROR"
            )

            print("=" * 70)

            print(
                f"Error type: "
                f"{type(e).__name__}"
            )

            print(
                f"Error: {str(e)}"
            )

            traceback.print_exc()

            raise

    # =========================================================
    # FORMAT RESULT
    # =========================================================

    def _format_result(
        self,
        hive_result: Dict[str, Any],
    ) -> Dict[str, Any]:

        # -----------------------------------------------------
        # Extract classes
        # -----------------------------------------------------

        classes = self._extract_classes(
            hive_result
        )

        # -----------------------------------------------------
        # Create class lookup
        # -----------------------------------------------------

        class_scores: Dict[str, float] = {}

        for item in classes:

            name = str(
                item.get(
                    "class",
                    ""
                )
            ).lower().strip()

            value = item.get(
                "value",
                0
            )

            try:

                value = float(value)

            except (
                TypeError,
                ValueError,
            ):

                value = 0.0

            if name:

                class_scores[name] = value

        # -----------------------------------------------------
        # MAIN SCORES
        # -----------------------------------------------------

        ai_generated_score = class_scores.get(
            "ai_generated",
            0.0
        )

        not_ai_generated_score = class_scores.get(
            "not_ai_generated",
            0.0
        )

        deepfake_score = class_scores.get(
            "deepfake",
            0.0
        )

        # -----------------------------------------------------
        # GENERATOR DETECTION
        # -----------------------------------------------------

        generator_scores = {}

        for generator in self.GENERATOR_CLASSES:

            score = class_scores.get(
                generator,
                0.0
            )

            if score > 0:

                generator_scores[
                    generator
                ] = score

        # -----------------------------------------------------
        # Find strongest generator
        # -----------------------------------------------------

        generator = None

        generator_score = 0.0

        if generator_scores:

            generator, generator_score = max(
                generator_scores.items(),
                key=lambda x: x[1]
            )

        # -----------------------------------------------------
        # IMPORTANT
        #
        # Generator scores are evidence of AI generation.
        #
        # We do NOT add all generator scores together because
        # they are model probabilities and doing so can distort
        # the result.
        #
        # Instead we use:
        #
        # 1. ai_generated
        # 2. deepfake
        # 3. strongest generator
        #
        # to establish the final verdict.
        # -----------------------------------------------------

        # -----------------------------------------------------
        # Overall fake score
        # -----------------------------------------------------

        fake_score = max(

            ai_generated_score,

            deepfake_score,

            generator_score,

        )

        # -----------------------------------------------------
        # Real score
        # -----------------------------------------------------

        real_score = max(

            0.0,

            min(

                1.0,

                1.0 - fake_score

            )

        )

        # -----------------------------------------------------
        # Special handling
        #
        # If Hive explicitly says AI-generated, it wins.
        # If Hive explicitly says deepfake, it wins.
        # If a generator has a strong score, it also wins.
        # -----------------------------------------------------

        ai_generated = (
            ai_generated_score
            >= self.AI_GENERATED_THRESHOLD
        )

        deepfake_detected = (
            deepfake_score
            >= self.DEEPFAKE_THRESHOLD
        )

        generator_detected = (
            generator_score
            >= self.GENERATOR_THRESHOLD
        )

        # -----------------------------------------------------
        # FINAL VERDICT
        # -----------------------------------------------------

        if deepfake_detected:

            prediction = "fake"

            detection_category = (
                "deepfake"
            )

        elif ai_generated:

            prediction = "fake"

            detection_category = (
                "ai_generated"
            )

        elif generator_detected:

            prediction = "fake"

            detection_category = (
                "generator_detected"
            )

        else:

            # -------------------------------------------------
            # If none of the fake signals crossed the threshold,
            # use Hive's main AI-generated probability.
            # -------------------------------------------------

            if (
                not_ai_generated_score
                >= self.AI_GENERATED_THRESHOLD
            ):

                prediction = "real"

                detection_category = (
                    "authentic"
                )

            else:

                prediction = "suspicious"

                detection_category = (
                    "inconclusive"
                )

        # -----------------------------------------------------
        # Percentages
        # -----------------------------------------------------

        fake_probability = round(
            fake_score * 100,
            2
        )

        real_probability = round(
            real_score * 100,
            2
        )

        ai_generated_probability = round(
            ai_generated_score * 100,
            2
        )

        deepfake_probability = round(
            deepfake_score * 100,
            2
        )

        generator_probability = round(
            generator_score * 100,
            2
        )

        # -----------------------------------------------------
        # Confidence
        # -----------------------------------------------------

        if prediction == "fake":

            confidence = fake_probability

        elif prediction == "real":

            confidence = real_probability

        else:

            confidence = round(
                max(
                    fake_probability,
                    real_probability,
                ),
                2
            )

        # -----------------------------------------------------
        # Findings
        # -----------------------------------------------------

        findings: List[str] = []

        findings.append(
            "Provider: Hive AI"
        )

        findings.append(
            "Detection Model: "
            "AI-Generated and Deepfake "
            "Content Detection"
        )

        findings.append(
            f"AI-generated probability: "
            f"{ai_generated_probability:.2f}%"
        )

        findings.append(
            f"Deepfake probability: "
            f"{deepfake_probability:.2f}%"
        )

        # -----------------------------------------------------
        # Generator finding
        # -----------------------------------------------------

        if generator:

            findings.append(
                f"Strongest generator signal: "
                f"{generator} "
                f"({generator_probability:.2f}%)"
            )

        # -----------------------------------------------------
        # AI generated
        # -----------------------------------------------------

        if ai_generated:

            findings.append(
                "Hive detected strong evidence "
                "of AI-generated content."
            )

        # -----------------------------------------------------
        # Deepfake
        # -----------------------------------------------------

        if deepfake_detected:

            findings.append(
                "Hive detected strong evidence "
                "of deepfake content."
            )

        # -----------------------------------------------------
        # Generator
        # -----------------------------------------------------

        if generator_detected:

            findings.append(
                f"Hive detected a strong "
                f"{generator} generator signal."
            )

        # -----------------------------------------------------
        # Authentic
        # -----------------------------------------------------

        if prediction == "real":

            findings.append(
                "Hive did not detect strong "
                "AI-generation or deepfake signals."
            )

        # -----------------------------------------------------
        # Suspicious
        # -----------------------------------------------------

        if prediction == "suspicious":

            findings.append(
                "The available Hive signals were "
                "not strong enough for a confident "
                "real or fake classification."
            )

        # -----------------------------------------------------
        # Top generator signals
        # -----------------------------------------------------

        top_generators = sorted(

            generator_scores.items(),

            key=lambda x: x[1],

            reverse=True,

        )[:10]

        generator_details = []

        for name, score in top_generators:

            generator_details.append({

                "name": name,

                "score": round(
                    score,
                    6
                ),

                "probability": round(
                    score * 100,
                    2
                ),

            })

        # -----------------------------------------------------
        # Raw classes
        # -----------------------------------------------------

        normalized_classes = []

        for item in classes:

            name = str(
                item.get(
                    "class",
                    ""
                )
            )

            value = item.get(
                "value",
                0
            )

            try:

                value = float(value)

            except (
                TypeError,
                ValueError,
            ):

                value = 0.0

            normalized_classes.append({

                "class": name,

                "value": value,

                "probability": round(
                    value * 100,
                    2
                ),

            })

        # -----------------------------------------------------
        # Recommendation
        # -----------------------------------------------------

        if prediction == "fake":

            if detection_category == "deepfake":

                recommendation = (
                    "The image shows strong indicators "
                    "of deepfake content. Treat it as "
                    "fake and verify the original source."
                )

            elif detection_category == "ai_generated":

                recommendation = (
                    "The image shows strong indicators "
                    "of AI-generated content. Treat it "
                    "as fake and verify the original source."
                )

            else:

                recommendation = (
                    "The image shows indicators of "
                    "AI-generated or synthetic content. "
                    "Treat it as fake and verify the "
                    "original source."
                )

        elif prediction == "real":

            recommendation = (
                "Hive did not detect strong indicators "
                "of AI-generated or deepfake content. "
                "This does not constitute forensic proof "
                "that the image is authentic."
            )

        else:

            recommendation = (
                "Hive could not classify the image "
                "with sufficient certainty. Additional "
                "verification is recommended."
            )

        # -----------------------------------------------------
        # Return
        # -----------------------------------------------------

        return {

            # =============================================
            # FRONTEND RESULT
            # =============================================

            "prediction":
                prediction,

            "verdict":
                prediction,

            "confidence":
                confidence,

            "fake_probability":
                fake_probability,

            "real_probability":
                real_probability,

            # =============================================
            # EXPLICIT DETECTION RESULTS
            # =============================================

            "ai_generated":
                ai_generated,

            "ai_generated_probability":
                ai_generated_probability,

            "deepfake_detected":
                deepfake_detected,

            "deepfake_probability":
                deepfake_probability,

            "generator_detected":
                generator_detected,

            "generator":
                generator,

            "generator_probability":
                generator_probability,

            # =============================================
            # CATEGORY
            # =============================================

            "detection_category":
                detection_category,

            # =============================================
            # GENERATOR INFORMATION
            # =============================================

            "top_generators":
                generator_details,

            "generator_scores":
                generator_scores,

            # =============================================
            # DETAILS
            # =============================================

            "findings":
                findings,

            "recommendation":
                recommendation,

            "detection_type":
                "image",

            "provider":
                "Hive AI",

            "model":
                hive_result.get(
                    "model"
                ),

            "version":
                hive_result.get(
                    "version"
                ),

            "task_id":
                hive_result.get(
                    "task_id"
                ),

            # =============================================
            # RAW SCORES
            # =============================================

            "score":
                fake_score,

            "ai_generated_score":
                ai_generated_score,

            "not_ai_generated_score":
                not_ai_generated_score,

            "deepfake_score":
                deepfake_score,

            # =============================================
            # ALL HIVE CLASSES
            # =============================================

            "classes":
                normalized_classes,

            # =============================================
            # RAW RESPONSE
            # =============================================

            "raw_result":
                hive_result,

        }

    # =========================================================
    # EXTRACT CLASSES
    # =========================================================

    def _extract_classes(
        self,
        hive_result: Dict[str, Any],
    ) -> List[Dict[str, Any]]:

        output = hive_result.get(
            "output",
            []
        )

        if not isinstance(
            output,
            list
        ):

            return []

        all_classes = []

        for output_item in output:

            if not isinstance(
                output_item,
                dict
            ):

                continue

            classes = output_item.get(
                "classes",
                []
            )

            if not isinstance(
                classes,
                list
            ):

                continue

            for item in classes:

                if isinstance(
                    item,
                    dict
                ):

                    all_classes.append(
                        item
                    )

        return all_classes