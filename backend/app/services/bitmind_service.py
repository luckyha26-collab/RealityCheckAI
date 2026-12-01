import os
import time
import requests

from dotenv import load_dotenv


load_dotenv()


class BitMindDetector:

    def __init__(self):

        # =====================================================
        # LOAD API KEY
        # =====================================================

        self.api_key = os.getenv(
            "BITMIND_API_KEY"
        )

        if not self.api_key:
            raise ValueError(
                "BITMIND_API_KEY is missing from .env"
            )

        # =====================================================
        # API ENDPOINT
        # =====================================================

        self.endpoint = (
            "https://api.bitmind.ai/"
            "oracle/v1/34/detect-video"
        )

    # =========================================================
    # ANALYZE VIDEO
    # =========================================================

    def analyze(
        self,
        file_path: str,
    ):

        start_time = time.time()

        # =====================================================
        # CHECK FILE
        # =====================================================

        if not os.path.exists(file_path):

            raise FileNotFoundError(
                f"Video file not found: {file_path}"
            )

        file_size = os.path.getsize(
            file_path
        )

        print(
            f"BitMind analyzing video: "
            f"{file_path}"
        )

        print(
            f"Video size: "
            f"{file_size} bytes"
        )

        # =====================================================
        # HEADERS
        # =====================================================

        headers = {
            "Authorization": (
                f"Bearer {self.api_key}"
            ),
        }

        # =====================================================
        # SEND VIDEO
        # =====================================================

        try:

            print(
                "Sending video to BitMind..."
            )

            print(
                f"Endpoint: {self.endpoint}"
            )

            # IMPORTANT:
            #
            # BitMind expects the multipart
            # field name to be "video".
            #
            with open(
                file_path,
                "rb",
            ) as video_file:

                files = {
                    "video": (
                        os.path.basename(file_path),
                        video_file,
                        "video/mp4",
                    )
                }

                response = requests.post(
                    self.endpoint,
                    headers=headers,
                    files=files,
                    timeout=300,
                )

            # =================================================
            # LOG RESPONSE
            # =================================================

            print(
                f"BitMind HTTP status: "
                f"{response.status_code}"
            )

            print(
                "BitMind response:"
            )

            print(
                response.text
            )

            # =================================================
            # HTTP ERROR
            # =================================================

            response.raise_for_status()

            # =================================================
            # PARSE JSON
            # =================================================

            result = response.json()

            # =================================================
            # PROCESSING TIME
            # =================================================

            processing_time_ms = round(
                (time.time() - start_time) * 1000,
                2,
            )

            print(
                "BitMind analysis completed."
            )

            print(
                f"Processing time: "
                f"{processing_time_ms:.2f} ms"
            )

            # =================================================
            # FORMAT RESULT
            # =================================================

            return self._format_result(
                result=result,
                processing_time_ms=processing_time_ms,
            )

        except requests.exceptions.RequestException as e:

            print(
                "BitMind request error:"
            )

            print(
                str(e)
            )

            raise RuntimeError(
                f"BitMind API request failed: {e}"
            )

        except ValueError as e:

            print(
                "BitMind JSON parsing error:"
            )

            print(
                str(e)
            )

            raise RuntimeError(
                "BitMind returned an invalid JSON response."
            )

        except Exception as e:

            print(
                "BitMind analysis error:"
            )

            print(
                str(e)
            )

            raise

    # =========================================================
    # FORMAT RESULT
    # =========================================================

    def _format_result(
        self,
        result: dict,
        processing_time_ms: float,
    ):

        # =====================================================
        # RAW VALUES
        # =====================================================

        is_ai = result.get(
            "isAI"
        )

        confidence = result.get(
            "confidence",
            0,
        )

        similarity = result.get(
            "similarity",
            0,
        )

        object_key = result.get(
            "objectKey"
        )

        thumbnail_object_key = result.get(
            "thumbnailObjectKey"
        )

        # =====================================================
        # CONVERT CONFIDENCE
        # =====================================================

        try:

            confidence = float(
                confidence
            )

        except (
            TypeError,
            ValueError,
        ):

            confidence = 0.0

        # =====================================================
        # BITMIND CONFIDENCE IS 0-1
        # =====================================================

        confidence_percent = round(
            confidence * 100,
            2,
        )

        # =====================================================
        # PREDICTION
        # =====================================================

        if is_ai is True:

            prediction = "Fake"

            fake_probability = (
                confidence_percent
            )

            real_probability = round(
                100 - confidence_percent,
                2,
            )

        elif is_ai is False:

            prediction = "Real"

            real_probability = (
                confidence_percent
            )

            fake_probability = round(
                100 - confidence_percent,
                2,
            )

        else:

            prediction = "Unknown"

            fake_probability = 0.0

            real_probability = 0.0

        # =====================================================
        # FINDINGS
        # =====================================================

        findings = []

        findings.append(
            "Detection Type: Video"
        )

        findings.append(
            f"Prediction: {prediction}"
        )

        findings.append(
            f"AI Detection: "
            f"{'Yes' if is_ai is True else 'No' if is_ai is False else 'Unknown'}"
        )

        findings.append(
            f"Confidence: "
            f"{confidence_percent:.2f}%"
        )

        findings.append(
            f"Similarity: "
            f"{similarity}"
        )

        if object_key:

            findings.append(
                f"Object Key: "
                f"{object_key}"
            )

        if thumbnail_object_key:

            findings.append(
                f"Thumbnail: "
                f"{thumbnail_object_key}"
            )

        # =====================================================
        # RETURN STANDARD RESULT
        # =====================================================

        return {

            "prediction":
                prediction,

            "confidence":
                confidence_percent,

            "fake_probability":
                fake_probability,

            "real_probability":
                real_probability,

            "processing_time_ms":
                processing_time_ms,

            "detection_type":
                "video",

            "provider":
                "BitMind",

            "findings":
                findings,

            "is_ai":
                is_ai,

            "similarity":
                similarity,

            "object_key":
                object_key,

            "thumbnail_object_key":
                thumbnail_object_key,

            # Keep original BitMind response
            "raw_result":
                result,
        }