import os
import re
import io

import httpx


URL_TEXT_CHAR_LIMIT = 2000
PDF_TEXT_CHAR_LIMIT = 8000


class NewsExtractionService:
    """
    Extracts analyzable text from a URL or an uploaded PDF file,
    so it can be passed into NewsDetector.analyze().

    URL scraping mirrors the original module's Flask endpoint
    (strip tags, collapse whitespace, cap at 2000 chars).

    PDF extraction uses real text extraction (pypdf) — the
    module's Flask backend never actually did this (it returned
    a hardcoded placeholder string). If pypdf finds little/no
    text (e.g. a scanned PDF), this falls back to Gemini's
    multimodal OCR, matching the capability the module's
    alternate Node backend had.
    """

    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")

    # ---------------------------------------------
    # URL SCRAPING
    # ---------------------------------------------

    def extract_from_url(self, url: str) -> str:

        headers = {"User-Agent": "Mozilla/5.0"}

        try:
            with httpx.Client(
                follow_redirects=True,
                timeout=5.0,
            ) as client:

                response = client.get(url, headers=headers)

            if not response.is_success:
                return f"Article content from {url}"

            html = response.text

            html = re.sub(
                r"<(script|style)[^>]*>.*?</\1>",
                " ",
                html,
                flags=re.DOTALL | re.IGNORECASE,
            )

            text = re.sub(r"<[^>]+>", " ", html)

            text = " ".join(text.split())

            return text[:URL_TEXT_CHAR_LIMIT] or f"Article content from {url}"

        except Exception as e:
            print(f"[URL Scraping Error] {e}")
            return f"Article content from {url}"

    # ---------------------------------------------
    # PDF TEXT EXTRACTION
    # ---------------------------------------------

    def extract_from_pdf(self, file_bytes: bytes) -> str:

        text = self._extract_pdf_text_locally(file_bytes)

        if text and len(text.strip()) >= 15:
            return text[:PDF_TEXT_CHAR_LIMIT]

        gemini_text = self._extract_pdf_text_via_gemini(file_bytes)

        if gemini_text and len(gemini_text.strip()) >= 15:
            return gemini_text[:PDF_TEXT_CHAR_LIMIT]

        raise ValueError(
            "No readable text could be extracted from that PDF. "
            "It may be a scanned/image-only document."
        )

    def _extract_pdf_text_locally(self, file_bytes: bytes) -> str:

        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(file_bytes))

            pages_text = [
                page.extract_text() or "" for page in reader.pages
            ]

            return " ".join(" ".join(pages_text).split())

        except Exception as e:
            print(f"[Local PDF Extraction Warning] {e}")
            return ""

    def _extract_pdf_text_via_gemini(self, file_bytes: bytes) -> str:

        if not self.api_key:
            return ""

        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=self.api_key)

            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=[
                    types.Part.from_bytes(
                        data=file_bytes,
                        mime_type="application/pdf",
                    ),
                    "Please extract and transcribe the entire text "
                    "contents of this PDF news article or press "
                    "release verbatim. Do not include any "
                    "conversational intro or outro. Just return the "
                    "pure extracted text of the document.",
                ],
            )

            return (response.text or "").strip()

        except Exception as e:
            print(f"[Gemini PDF Extraction Warning] {e}")
            return ""
