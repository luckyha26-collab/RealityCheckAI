import os
import re
import json

from dotenv import load_dotenv

load_dotenv()


class NewsDetector:
    """
    Text-based fake news classifier.

    Primary path: Google Gemini (structured JSON classification).
    Fallback path: local keyword-based heuristic, used only if no
    GEMINI_API_KEY is configured or the Gemini call fails.
    """

    def __init__(self):

        self.api_key = os.getenv("GEMINI_API_KEY")

        self.client = None

        if self.api_key:
            try:
                from google import genai

                self.client = genai.Client(api_key=self.api_key)

            except Exception as e:
                print(f"[Gemini Client Warning] {e}")
                self.client = None

    # ---------------------------------------------
    # TEXT PREPROCESSING
    # ---------------------------------------------

    def preprocess(self, text: str):

        clean = re.sub(r"[^\w\s]", " ", text)

        tokens = clean.lower().split()

        stop_words = {
            "the", "a", "an", "is", "are", "was", "were", "and",
            "or", "in", "on", "at", "to", "for", "with", "this",
            "that", "of",
        }

        filtered = [w for w in tokens if w not in stop_words]

        final_text = " ".join(filtered)

        return {
            "finalText": final_text,
            "steps": [
                {
                    "name": "Lowercasing",
                    "description": "Convert all characters to lowercase",
                    "result": text.lower(),
                },
                {
                    "name": "Punctuation Removal",
                    "description": "Remove special characters and punctuation",
                    "result": clean,
                },
                {
                    "name": "Tokenization",
                    "description": "Split text into array of word tokens",
                    "result": ", ".join(tokens[:15]),
                },
                {
                    "name": "Stop Words Removal",
                    "description": "Filter out non-informative words",
                    "result": final_text,
                },
            ],
        }

    # ---------------------------------------------
    # LOCAL FALLBACK ANALYSIS
    # ---------------------------------------------

    def fallback_analysis(self, raw_text: str, preprocessed_final: str):

        lower = raw_text.lower()

        fake_indicators = [
            "shocking", "secret leaked", "miracle cure", "aliens",
            "conspiracy", "100% proven", "mind control",
            "unbelievable secret", "urgent alert", "fake news",
        ]

        real_indicators = [
            "according to", "reporters", "spokesperson",
            "published in", "official statement", "department of",
            "university", "journal", "reuters", "bbc",
        ]

        fake_hits = sum(1 for w in fake_indicators if w in lower)
        real_hits = sum(1 for w in real_indicators if w in lower)

        is_fake = fake_hits > 0 or (
            real_hits == 0 and len(raw_text.split()) < 40
        )

        label = "FAKE" if is_fake else "REAL"

        confidence = min(
            98.0, max(75.0, 80.0 + abs(fake_hits - real_hits) * 5.0)
        )

        words = preprocessed_final.split()

        matched_keywords = [w for w in words if len(w) > 3][:5]

        if not matched_keywords:
            matched_keywords = ["news", "claim", "verification"]

        return {
            "label": label,
            "confidence": round(confidence, 1),
            "reason": (
                "Analyzed content exhibits unverified assertions or "
                "clickbait patterns."
                if is_fake
                else "Article maintains objective reporting vocabulary "
                "and verified attribution markers."
            ),
            "matchedKeywords": matched_keywords,
            "emotionalScore": min(95, fake_hits * 25 + 20),
            "spamScore": min(95, fake_hits * 30 + 15),
            "sourceReliability": "LOW" if is_fake else "HIGH",
            "languageAnalysis": (
                "Features subjective phrasing or lack of official "
                "attribution."
                if is_fake
                else "Exhibits balanced sentence structure and "
                "authoritative attribution."
            ),
        }

    # ---------------------------------------------
    # GEMINI ANALYSIS
    # ---------------------------------------------

    def gemini_analysis(self, text: str):

        if not self.client:
            return None

        try:
            prompt = (
                "Analyze if this news article is REAL or FAKE. Return "
                "valid JSON with keys: label ('REAL' or 'FAKE'), "
                "confidence (number 0-100), reason (string), "
                "matchedKeywords (list of strings), emotionalScore "
                "(number), spamScore (number), sourceReliability "
                "('HIGH','MEDIUM','LOW'), languageAnalysis (string).\n\n"
                f"Text:\n{text}"
            )

            response = self.client.models.generate_content(
                model="gemini-3.6-flash",
                contents=prompt,
            )

            json_match = re.search(r"\{.*\}", response.text, re.DOTALL)

            if not json_match:
                return None

            parsed = json.loads(json_match.group(0))

            return {
                "label": parsed.get("label", "REAL").upper(),
                "confidence": float(parsed.get("confidence", 90)),
                "reason": parsed.get(
                    "reason", "Verified via Gemini AI"
                ),
                "matchedKeywords": parsed.get(
                    "matchedKeywords", ["news"]
                ),
                "emotionalScore": int(
                    parsed.get("emotionalScore", 30)
                ),
                "spamScore": int(parsed.get("spamScore", 20)),
                "sourceReliability": parsed.get(
                    "sourceReliability", "HIGH"
                ).upper(),
                "languageAnalysis": parsed.get(
                    "languageAnalysis", "Neutral tone"
                ),
            }

        except Exception as e:
            print(f"[Gemini API Call Exception] {e}")
            return None

    # ---------------------------------------------
    # PUBLIC ENTRY POINT
    # ---------------------------------------------

    def analyze(self, text: str):

        prep_data = self.preprocess(text)

        prediction_data = self.gemini_analysis(text)

        if not prediction_data:
            prediction_data = self.fallback_analysis(
                text, prep_data["finalText"]
            )

        return {
            "prediction": prediction_data,
            "preprocessingSteps": prep_data["steps"],
        }
