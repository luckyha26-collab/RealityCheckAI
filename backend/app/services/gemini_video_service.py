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
# ANALYZE VIDEO WITH GEMINI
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
        # WAIT FOR VIDEO PROCESSING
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
                f"Gemini video state: {state_name}"
            )


            # Video is ready
            if state_name == "ACTIVE":

                print(
                    "Gemini video processing complete."
                )

                break


            # Video processing failed
            if state_name == "FAILED":

                raise Exception(
                    "Gemini failed to process the video"
                )


            # Timeout protection
            if (
                time.time() - start_time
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
        # ANALYSIS PROMPT
        # =================================================

        prompt = """
You are an AI media analysis system for a cybersecurity
platform called Reality Check.

Analyze the uploaded video for possible signs of:

- AI-generated content
- Deepfake manipulation
- Synthetic faces
- Face replacement
- Unnatural facial movement
- Unnatural blinking
- Lip synchronization problems
- Temporal inconsistencies
- Frame artifacts
- Distorted facial features
- Unnatural skin textures
- Lighting inconsistencies
- Background warping
- Synthetic-looking motion

You MUST classify the video into exactly ONE category:

REAL
or
FAKE

Use FAKE if there are meaningful signs that the video is:
AI-generated, synthetic, manipulated, or deepfaked.

Use REAL if the video appears authentic and there are no
meaningful signs of AI generation or manipulation.

Return ONLY valid JSON.

Use exactly this format:

{
    "verdict": "REAL",
    "confidence": 0,
    "reasons": [
        "reason 1",
        "reason 2"
    ]
}

Rules:

- verdict must be exactly REAL or FAKE
- confidence must be a number from 0 to 100
- reasons must be an array
- do not use Markdown
- do not add any text outside the JSON
"""


        # =================================================
        # SEND VIDEO TO GEMINI
        # =================================================

        print(
            "Sending video to Gemini for analysis..."
        )


        response = client.models.generate_content(

            # Change this model if your Gemini account
            # does not support it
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


        print("Gemini response:")
        print(text)


        # =================================================
        # CLEAN MARKDOWN IF PRESENT
        # =================================================

        if text.startswith("```json"):

            text = text[len("```json"):]


        elif text.startswith("```"):

            text = text[len("```"):]


        if text.endswith("```"):

            text = text[:-3]


        text = text.strip()


        # =================================================
        # PARSE JSON
        # =================================================

        try:

            gemini_result = json.loads(text)


        except json.JSONDecodeError as e:

            raise Exception(
                "Gemini returned invalid JSON: "
                f"{text}"
            ) from e


        # =================================================
        # NORMALIZE VERDICT
        # =================================================

        verdict = str(
            gemini_result.get(
                "verdict",
                "REAL"
            )
        ).upper().strip()


        if verdict not in {"REAL", "FAKE"}:

            raise Exception(
                f"Invalid verdict returned by Gemini: "
                f"{verdict}"
            )


        # =================================================
        # NORMALIZE CONFIDENCE
        # =================================================

        try:

            confidence = float(
                gemini_result.get(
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


        except (
            TypeError,
            ValueError,
        ):

            confidence = 0


        # =================================================
        # NORMALIZE REASONS
        # =================================================

        reasons = gemini_result.get(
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

            "result": verdict,

            "confidence": confidence,

            "reasons": reasons,

            "provider": "Google Gemini",

            "detection_type": "video",
        }


    finally:

        # =================================================
        # DELETE FILE FROM GEMINI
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
                    "Could not delete video from Gemini:"
                )

                print(str(e))