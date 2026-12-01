import os
import json
import time

from google import genai
from dotenv import load_dotenv


# =========================================================
# LOAD ENVIRONMENT VARIABLES
# =========================================================

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError(
        "GEMINI_API_KEY is missing from .env"
    )


client = genai.Client(
    api_key=API_KEY
)


# =========================================================
# ANALYZE VIDEO
# =========================================================

def analyze_video_with_gemini(video_path: str):

    uploaded_file = None

    try:

        print(
            f"Uploading video to Gemini: {video_path}"
        )


        # =================================================
        # UPLOAD VIDEO
        # =================================================

        uploaded_file = client.files.upload(
            file=video_path
        )


        print(
            f"Gemini file uploaded: "
            f"{uploaded_file.name}"
        )


        # =================================================
        # WAIT FOR PROCESSING
        # =================================================

        max_wait_time = 300

        start_time = time.time()


        while True:

            state = uploaded_file.state

            state_name = (
                state.name
                if state
                else None
            )


            print(
                f"Gemini video state: "
                f"{state_name}"
            )


            # Ready
            if state_name == "ACTIVE":

                print(
                    "Gemini video processing complete."
                )

                break


            # Failed
            if state_name == "FAILED":

                raise Exception(
                    "Gemini failed to process the video"
                )


            # Timeout
            if (
                time.time()
                - start_time
                > max_wait_time
            ):

                raise Exception(
                    "Timed out waiting for Gemini "
                    "to process the video"
                )


            print(
                "Gemini is processing the video..."
            )

            time.sleep(5)


            uploaded_file = client.files.get(
                name=uploaded_file.name
            )


        # =================================================
        # GEMINI PROMPT
        # =================================================

        prompt = """
You are an AI media analysis system for a cybersecurity
platform called Reality Check.

Analyze this video for signs of:

- AI-generated content
- Deepfake manipulation
- Face replacement
- Synthetic faces
- Artificial facial movement
- Unnatural blinking
- Lip synchronization problems
- Frame inconsistencies
- Temporal artifacts
- Visual distortions
- Unnatural skin texture
- Lighting inconsistencies
- Background warping
- Synthetic-looking motion

You MUST classify the video into exactly ONE of these two
categories:

REAL
FAKE

Use FAKE when there are meaningful signs that the video is
AI-generated, manipulated, synthetic, or deepfaked.

Use REAL when the video appears to be authentic and there are
no meaningful signs of AI generation or deepfake manipulation.

Return ONLY valid JSON.

Use exactly this format:

{
    "verdict": "REAL" or "FAKE",
    "confidence": number between 0 and 100,
    "reasons": [
        "reason 1",
        "reason 2"
    ]
}

Do not include Markdown.
Do not include explanations outside the JSON.
"""


        # =================================================
        # SEND TO GEMINI
        # =================================================

        print(
            "Sending video to Gemini for analysis..."
        )


        response = client.models.generate_content(

            model="gemini-3.7-flash",

            contents=[
                uploaded_file,
                prompt,
            ],

        )


        text = (
            response.text.strip()
            if response.text
            else ""
        )


        print(
            "Gemini response:"
        )

        print(text)


        # =================================================
        # CLEAN JSON
        # =================================================

        if text.startswith("```json"):

            text = text.replace(
                "```json",
                "",
                1
            )


        if text.startswith("```"):

            text = text.replace(
                "```",
                "",
                1
            )


        if text.endswith("```"):

            text = text[:-3]


        text = text.strip()


        # =================================================
        # PARSE JSON
        # =================================================

        try:

            result = json.loads(text)

        except json.JSONDecodeError:

            raise Exception(
                f"Gemini returned invalid JSON: {text}"
            )


        # =================================================
        # NORMALIZE VERDICT
        # =================================================

        verdict = str(
            result.get(
                "verdict",
                "REAL"
            )
        ).upper().strip()


        # Only allow REAL or FAKE
        if verdict not in {
            "REAL",
            "FAKE",
        }:

            verdict = "REAL"


        # =================================================
        # NORMALIZE CONFIDENCE
        # =================================================

        try:

            confidence = float(
                result.get(
                    "confidence",
                    0
                )
            )


            confidence = max(
                0,
                min(
                    100,
                    confidence
                )
            )


            confidence = round(
                confidence,
                2
            )

        except Exception:

            confidence = 0


        # =================================================
        # NORMALIZE REASONS
        # =================================================

        reasons = result.get(
            "reasons",
            []
        )


        if not isinstance(
            reasons,
            list
        ):

            reasons = [
                str(reasons)
            ]


        # =================================================
        # FINAL RESPONSE
        # =================================================

        return {

            "verdict": verdict,

            "confidence": confidence,

            "reasons": reasons,

            "provider": "Google Gemini",

            "detection_type": "video",

        }


    finally:

        # =================================================
        # DELETE GEMINI UPLOADED FILE
        # =================================================

        if uploaded_file:

            try:

                client.files.delete(
                    name=uploaded_file.name
                )

                print(
                    "Deleted video from Gemini."
                )

            except Exception as e:

                print(
                    "Could not delete Gemini video:"
                )

                print(str(e))