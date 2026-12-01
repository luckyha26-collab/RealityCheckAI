import os
import base64
import mimetypes
import requests
import time

from dotenv import load_dotenv


load_dotenv()


class HiveDetector:

    API_URL = (
        "https://api.thehive.ai/api/v3/"
        "hive/ai-generated-and-deepfake-content-detection"
    )

    def __init__(self):

        self.api_key = os.getenv("HIVE_API_KEY")

        if not self.api_key:
            raise ValueError(
                "HIVE_API_KEY is missing from .env"
            )

    # =========================================================
    # ANALYZE IMAGE
    # =========================================================

    def analyze(self, file_path: str):

        start_time = time.time()

        if not os.path.isfile(file_path):

            raise FileNotFoundError(
                f"File not found: {file_path}"
            )

        print("=" * 70)
        print("HIVE AI ANALYSIS")
        print("=" * 70)

        print(
            f"File: {file_path}"
        )

        file_size = os.path.getsize(file_path)

        print(
            f"Size: {file_size:,} bytes "
            f"({file_size / 1024 / 1024:.2f} MB)"
        )

        # =====================================================
        # MIME TYPE
        # =====================================================

        mime_type, _ = mimetypes.guess_type(
            file_path
        )

        if not mime_type:

            mime_type = "application/octet-stream"

        print(
            f"MIME type: {mime_type}"
        )

        # =====================================================
        # READ FILE
        # =====================================================

        with open(
            file_path,
            "rb",
        ) as f:

            file_bytes = f.read()

        # =====================================================
        # BASE64
        # =====================================================

        encoded_file = base64.b64encode(
            file_bytes
        ).decode("utf-8")

        media_base64 = (
            f"data:{mime_type};base64,{encoded_file}"
        )

        # =====================================================
        # PAYLOAD
        # =====================================================

        payload = {

            "media_metadata": True,

            "input": [

                {
                    "media_base64": media_base64
                }

            ],
        }

        # =====================================================
        # HEADERS
        # =====================================================

        headers = {

            "Authorization":
                f"Bearer {self.api_key}",

            "Content-Type":
                "application/json",
        }

        print(
            "Sending image to Hive..."
        )

        # =====================================================
        # API REQUEST
        # =====================================================

        try:

            response = requests.post(

                self.API_URL,

                headers=headers,

                json=payload,

                timeout=120,
            )

        except requests.RequestException as e:

            print(
                "Hive request failed:"
            )

            print(
                str(e)
            )

            raise RuntimeError(
                f"Hive API request failed: {e}"
            )

        processing_time_ms = round(
            (
                time.time()
                - start_time
            ) * 1000,
            2,
        )

        print(
            f"Hive response status: "
            f"{response.status_code}"
        )

        # =====================================================
        # RESPONSE
        # =====================================================

        try:

            result = response.json()

        except ValueError:

            print(
                "Hive returned non-JSON response:"
            )

            print(
                response.text
            )

            raise RuntimeError(
                "Hive returned an invalid JSON response."
            )

        print(
            "HIVE RESPONSE:"
        )

        print(
            result
        )

        # =====================================================
        # HTTP ERROR
        # =====================================================

        if response.status_code < 200 or response.status_code >= 300:

            raise RuntimeError(
                "Hive API error: "
                f"{response.status_code} - "
                f"{result}"
            )

        # =====================================================
        # FORMAT RESULT
        # =====================================================

        return self._format_result(

            result=result,

            processing_time_ms=processing_time_ms,
        )

    # =========================================================
    # FORMAT RESULT
    # =========================================================

    def _format_result(
        self,
        result: dict,
        processing_time_ms: float,
    ):

        # =====================================================
        # BASIC VALIDATION
        # =====================================================

        if not isinstance(result, dict):

            raise RuntimeError(
                "Hive returned an invalid result."
            )

        output = result.get(
            "output",
            []
        )

        if not isinstance(
            output,
            list
        ) or not output:

            raise RuntimeError(
                "Hive response does not contain output data."
            )

        first_output = output[0]

        if not isinstance(
            first_output,
            dict
        ):

            raise RuntimeError(
                "Hive output format is invalid."
            )

        classes = first_output.get(
            "classes",
            []
        )

        if not isinstance(
            classes,
            list
        ):

            classes = []

        # =====================================================
        # EXTRACT CLASSES
        # =====================================================

        class_scores = {}

        for item in classes:

            if not isinstance(
                item,
                dict
            ):

                continue

            class_name = item.get(
                "class"
            )

            value = item.get(
                "value"
            )

            if not class_name:

                continue

            try:

                value = float(value)

            except (
                TypeError,
                ValueError,
            ):

                continue

            class_scores[
                str(class_name).lower().strip()
            ] = value

        # =====================================================
        # MAIN HIVE SCORES
        # =====================================================

        ai_generated = class_scores.get(
            "ai_generated",
            0.0
        )

        not_ai_generated = class_scores.get(
            "not_ai_generated",
            0.0
        )

        # =====================================================
        # KEEP SCORES BETWEEN 0 AND 1
        # =====================================================

        ai_generated = max(
            0.0,
            min(
                1.0,
                ai_generated
            )
        )

        not_ai_generated = max(
            0.0,
            min(
                1.0,
                not_ai_generated
            )
        )

        # =====================================================
        # CONVERT TO PERCENTAGE
        # =====================================================

        fake_probability = round(
            ai_generated * 100.0,
            2
        )

        real_probability = round(
            not_ai_generated * 100.0,
            2
        )

        # =====================================================
        # PREDICTION
        # =====================================================

        if ai_generated > not_ai_generated:

            prediction = "fake"

            confidence = fake_probability

        else:

            prediction = "real"

            confidence = real_probability

        # =====================================================
        # DETECT GENERATOR
        # =====================================================

        generator_classes = {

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

        detected_generators = []

        for class_name in generator_classes:

            value = class_scores.get(
                class_name
            )

            if value is None:

                continue

            percentage = value * 100

            # Only show meaningful generator
            # probabilities.

            if percentage >= 1.0:

                detected_generators.append({

                    "name":
                        class_name,

                    "probability":
                        round(
                            percentage,
                            2
                        ),
                })

        detected_generators.sort(
            key=lambda x: x["probability"],
            reverse=True
        )

        # =====================================================
        # FINDINGS
        # =====================================================

        findings = []

        findings.append(
            "Hive AI Generated and Deepfake "
            "Content Detection"
        )

        findings.append(
            f"AI-generated probability: "
            f"{fake_probability:.2f}%"
        )

        findings.append(
            f"Not-AI-generated probability: "
            f"{real_probability:.2f}%"
        )

        findings.append(
            f"Final prediction: "
            f"{prediction}"
        )

        if detected_generators:

            top_generators = detected_generators[:5]

            generator_text = ", ".join(

                f"{item['name']} "
                f"({item['probability']:.2f}%)"

                for item in top_generators
            )

            findings.append(
                "Possible AI generators: "
                f"{generator_text}"
            )

        # =====================================================
        # FRAME INFORMATION
        # =====================================================

        extra = first_output.get(
            "extra",
            []
        )

        frame_index = None

        timestamp = None

        if isinstance(
            extra,
            list
        ):

            for item in extra:

                if not isinstance(
                    item,
                    dict
                ):

                    continue

                name = item.get(
                    "name"
                )

                value = item.get(
                    "value"
                )

                if name == "frame_index":

                    frame_index = value

                elif name == "timestamp":

                    timestamp = value

        # =====================================================
        # RECOMMENDATION
        # =====================================================

        if prediction == "fake":

            recommendation = (

                "Hive detected a high probability "
                "that this image is AI-generated "
                "or synthetic. Review the original "
                "source and metadata if forensic "
                "verification is required."
            )

        else:

            recommendation = (

                "Hive detected a higher probability "
                "that this image is not AI-generated. "
                "This does not guarantee authenticity, "
                "so independent verification is still "
                "recommended for important content."
            )

        # =====================================================
        # FINAL RESPONSE
        # =====================================================

        return {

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

            "ai_generated_probability":
                fake_probability,

            "not_ai_generated_probability":
                real_probability,

            "processing_time_ms":
                processing_time_ms,

            "detection_type":
                "image",

            "provider":
                "Hive AI",

            "findings":
                findings,

            "recommendation":
                recommendation,

            "score":
                ai_generated,

            "ai_generated":
                ai_generated,

            "not_ai_generated":
                not_ai_generated,

            "detected_generators":
                detected_generators,

            "frame_index":
                frame_index,

            "timestamp":
                timestamp,

            "task_id":
                result.get(
                    "task_id"
                ),

            "model":
                result.get(
                    "model"
                ),

            "version":
                result.get(
                    "version"
                ),

            "models":
                classes,

            "raw_result":
                result,
        }