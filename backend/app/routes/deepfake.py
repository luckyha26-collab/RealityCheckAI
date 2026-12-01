import os
import uuid
import shutil
import time
import traceback
import asyncio

from typing import Optional

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException,
    Depends,
)

from sqlalchemy.orm import Session

from app.services.hive_image_service import HiveImageDetector
from app.services.hive_video_service import HiveVideoDetector
from app.services.modulate_audio_service import ModulateAudioDetector
from app.database import get_db
from app.dependencies import get_current_user
from app.history_service import save_analysis_record
from app.media_storage import store_media
from app.models import User


# =========================================================
# MODULE LOAD
# =========================================================

print("=" * 80, flush=True)
print("REALITY CHECK: deepfake.py LOADED", flush=True)
print(f"FILE LOCATION: {__file__}", flush=True)
print("=" * 80, flush=True)


router = APIRouter()


# =========================================================
# CONFIGURATION
# =========================================================

UPLOAD_DIR = "uploads"

os.makedirs(
    UPLOAD_DIR,
    exist_ok=True,
)


IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
}


VIDEO_EXTENSIONS = {
    ".mp4",
    ".mov",
    ".avi",
    ".mkv",
    ".webm",
}


AUDIO_EXTENSIONS = {
    ".mp3",
    ".wav",
    ".ogg",
    ".flac",
    ".m4a",
    ".aac",
    ".opus",
}


# =========================================================
# DETECTORS (lazy-initialized so missing optional API keys
# only affect the endpoint that uses them, not app startup)
# =========================================================

_image_detector: Optional[HiveImageDetector] = None
_video_detector: Optional[HiveVideoDetector] = None
_audio_detector: Optional[ModulateAudioDetector] = None


def _get_detector(kind: str):
    global _image_detector, _video_detector, _audio_detector
    try:
        if kind == "image":
            if _image_detector is None:
                _image_detector = HiveImageDetector()
            return _image_detector
        if kind == "video":
            if _video_detector is None:
                _video_detector = HiveVideoDetector()
            return _video_detector
        if kind == "audio":
            if _audio_detector is None:
                _audio_detector = ModulateAudioDetector()
            return _audio_detector
    except ValueError as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Deepfake {kind} detector is not configured: {exc}",
        ) from exc
    raise ValueError(f"Unknown detector kind: {kind}")


# =========================================================
# HEALTH
# =========================================================

@router.get("/health")
def health():

    print(
        "[DEEPFAKE] /health CALLED",
        flush=True,
    )

    return {
        "status": "Backend Working",
        "image_detector": "Hive AI",
        "video_detector": "Hive AI",
        "audio_detector": "Modulate AI",
    }


# =========================================================
# TEST ENDPOINT
# =========================================================

@router.get("/test")
def test():

    print(
        "[DEEPFAKE] /test CALLED",
        flush=True,
    )

    return {
        "success": True,
        "message": "Deepfake route is reachable",
    }


# =========================================================
# MAIN ANALYZE ENDPOINT
# =========================================================

@router.post("/analyze")
async def analyze_deepfake(

    file: UploadFile = File(...),

    detection_type: str = Form(...),

    current_user: User = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    request_id = str(uuid.uuid4())

    start_time = time.time()

    filepath = None

    print("", flush=True)
    print("=" * 80, flush=True)
    print(
        f"[DEEPFAKE] ANALYZE REQUEST RECEIVED",
        flush=True,
    )
    print(
        f"[DEEPFAKE] Request ID: {request_id}",
        flush=True,
    )
    print(
        f"[DEEPFAKE] Filename: {file.filename}",
        flush=True,
    )
    print(
        f"[DEEPFAKE] Content-Type: {file.content_type}",
        flush=True,
    )
    print(
        f"[DEEPFAKE] Detection Type RAW: {detection_type}",
        flush=True,
    )
    print("=" * 80, flush=True)


    try:

        # =================================================
        # DETECTION TYPE
        # =================================================

        detection_type = (
            detection_type
            .lower()
            .strip()
        )

        print(
            f"[DEEPFAKE] Detection Type NORMALIZED: "
            f"{detection_type}",
            flush=True,
        )


        if detection_type not in {
            "image",
            "video",
            "audio",
        }:

            print(
                "[DEEPFAKE] ERROR: Invalid detection type",
                flush=True,
            )

            raise HTTPException(
                status_code=400,
                detail=(
                    "Invalid detection type. "
                    "Use image, video, or audio."
                ),
            )


        # =================================================
        # FILE VALIDATION
        # =================================================

        if not file.filename:

            print(
                "[DEEPFAKE] ERROR: No filename",
                flush=True,
            )

            raise HTTPException(
                status_code=400,
                detail="No file selected.",
            )


        extension = os.path.splitext(
            file.filename
        )[1].lower()


        print(
            f"[DEEPFAKE] Extension: {extension}",
            flush=True,
        )


        # =================================================
        # VALIDATE EXTENSION
        # =================================================

        if detection_type == "image":

            if extension not in IMAGE_EXTENSIONS:

                raise HTTPException(
                    status_code=400,
                    detail="Invalid image format.",
                )


        elif detection_type == "video":

            if extension not in VIDEO_EXTENSIONS:

                print(
                    "[DEEPFAKE] ERROR: Invalid video extension",
                    flush=True,
                )

                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Invalid video format. "
                        "Use MP4, MOV, AVI, MKV, or WEBM."
                    ),
                )


        elif detection_type == "audio":

            if extension not in AUDIO_EXTENSIONS:

                print(
                    "[DEEPFAKE] ERROR: Invalid audio extension",
                    flush=True,
                )

                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Invalid audio format. "
                        "Use MP3, WAV, OGG, FLAC, M4A, AAC, or OPUS."
                    ),
                )


        # =================================================
        # CREATE TEMP FILE
        # =================================================

        filename = (
            f"{uuid.uuid4()}"
            f"{extension}"
        )

        filepath = os.path.join(
            UPLOAD_DIR,
            filename,
        )


        print(
            f"[DEEPFAKE] Saving uploaded file...",
            flush=True,
        )

        print(
            f"[DEEPFAKE] Temporary path: {filepath}",
            flush=True,
        )


        # =================================================
        # SAVE FILE
        # =================================================

        with open(
            filepath,
            "wb",
        ) as buffer:

            shutil.copyfileobj(
                file.file,
                buffer,
            )


        file_size = os.path.getsize(
            filepath
        )


        print(
            f"[DEEPFAKE] File saved successfully",
            flush=True,
        )

        print(
            f"[DEEPFAKE] File size: {file_size} bytes",
            flush=True,
        )


        # =================================================
        # IMAGE
        # =================================================

        if detection_type == "image":

            print("", flush=True)
            print(
                "[DEEPFAKE] >>> IMAGE PROCESSING",
                flush=True,
            )

            print(
                "[DEEPFAKE] Provider: Hive AI",
                flush=True,
            )

            print(
                "[DEEPFAKE] Calling Hive detector...",
                flush=True,
            )


            result = await _get_detector("image").analyze(
                filepath
            )


            print(
                "[DEEPFAKE] Hive detector returned",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Hive result: {result}",
                flush=True,
            )


            if not isinstance(result, dict):

                raise Exception(
                    "Hive returned invalid result."
                )


            result["detection_type"] = "image"
            result["provider"] = "Hive AI"

            # Keep the original file so History can show/play it
            media_info = await asyncio.to_thread(
                store_media,
                filepath,
                current_user.id,
                extension,
                file.content_type,
                file.filename,
            )

            await asyncio.to_thread(
                save_analysis_record,
                db,
                current_user.id,
                "image",
                {**result, **media_info},
                file.filename,
            )

            print(
                "[DEEPFAKE] <<< IMAGE PROCESSING COMPLETE",
                flush=True,
            )

            return result


        # =================================================
        # VIDEO
        # =================================================

        elif detection_type == "video":

            print("", flush=True)
            print(
                "[DEEPFAKE] >>> VIDEO PROCESSING",
                flush=True,
            )

            print(
                "[DEEPFAKE] Provider: Hive AI",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Video file: {filepath}",
                flush=True,
            )

            print(
                "[DEEPFAKE] Calling Hive AI detector...",
                flush=True,
            )


            result = await _get_detector("video").analyze(
                filepath
            )


            print(
                "[DEEPFAKE] Hive AI detector returned",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Hive AI raw/normalized result: {result}",
                flush=True,
            )


            if not isinstance(result, dict):

                raise Exception(
                    "Hive AI returned invalid result."
                )


            result["detection_type"] = "video"
            result["provider"] = "Hive AI"

            # Keep the original file so History can show/play it
            media_info = await asyncio.to_thread(
                store_media,
                filepath,
                current_user.id,
                extension,
                file.content_type,
                file.filename,
            )

            await asyncio.to_thread(
                save_analysis_record,
                db,
                current_user.id,
                "video",
                {**result, **media_info},
                file.filename,
            )

            print(
                "[DEEPFAKE] <<< VIDEO PROCESSING COMPLETE",
                flush=True,
            )


            return result


        # =================================================
        # AUDIO
        # =================================================

        elif detection_type == "audio":

            print("", flush=True)
            print(
                "[DEEPFAKE] >>> AUDIO PROCESSING",
                flush=True,
            )

            print(
                "[DEEPFAKE] Provider: Modulate AI",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Audio file: {filepath}",
                flush=True,
            )

            print(
                "[DEEPFAKE] Calling Modulate AI detector...",
                flush=True,
            )


            result = await _get_detector("audio").analyze(
                filepath
            )


            print(
                "[DEEPFAKE] Modulate AI detector returned",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Modulate result: {result}",
                flush=True,
            )


            if not isinstance(result, dict):

                raise Exception(
                    "Modulate AI returned invalid result."
                )


            result["detection_type"] = "audio"
            result["provider"] = "Modulate AI"

            # Keep the original file so History can show/play it
            media_info = await asyncio.to_thread(
                store_media,
                filepath,
                current_user.id,
                extension,
                file.content_type,
                file.filename,
            )

            await asyncio.to_thread(
                save_analysis_record,
                db,
                current_user.id,
                "audio",
                {**result, **media_info},
                file.filename,
            )

            print(
                "[DEEPFAKE] <<< AUDIO PROCESSING COMPLETE",
                flush=True,
            )


            return result


    except HTTPException:

        print(
            "[DEEPFAKE] HTTPException occurred",
            flush=True,
        )

        raise


    except Exception as e:

        print("", flush=True)
        print("=" * 80, flush=True)
        print(
            "[DEEPFAKE] !!! ANALYSIS ERROR !!!",
            flush=True,
        )
        print(
            f"[DEEPFAKE] Request ID: {request_id}",
            flush=True,
        )
        print(
            f"[DEEPFAKE] Error Type: {type(e).__name__}",
            flush=True,
        )
        print(
            f"[DEEPFAKE] Error: {e}",
            flush=True,
        )

        print(
            "[DEEPFAKE] Full traceback:",
            flush=True,
        )

        traceback.print_exc()

        print("=" * 80, flush=True)

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


    finally:

        processing_time = (
            time.time() - start_time
        ) * 1000


        print(
            f"[DEEPFAKE] Processing time: "
            f"{processing_time:.2f} ms",
            flush=True,
        )


        if filepath and os.path.exists(filepath):

            try:

                os.remove(filepath)

                print(
                    f"[DEEPFAKE] Deleted temporary file: "
                    f"{filepath}",
                    flush=True,
                )

            except Exception as e:

                print(
                    f"[DEEPFAKE] Could not delete temporary file: "
                    f"{e}",
                    flush=True,
                )
'''import os
import uuid
import shutil
import time
import traceback

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException,
)

from app.services.hive_image_service import HiveImageDetector
from app.services.hive_video_service import HiveVideoDetector
from app.services.modulate_audio_service import ModulateAudioDetector


# =========================================================
# MODULE LOAD
# =========================================================

print("=" * 80, flush=True)
print("REALITY CHECK: deepfake.py LOADED", flush=True)
print(f"FILE LOCATION: {__file__}", flush=True)
print("=" * 80, flush=True)


router = APIRouter()


# =========================================================
# CONFIGURATION
# =========================================================

UPLOAD_DIR = "uploads"

os.makedirs(
    UPLOAD_DIR,
    exist_ok=True,
)


IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
}


VIDEO_EXTENSIONS = {
    ".mp4",
    ".mov",
    ".avi",
    ".mkv",
    ".webm",
}


AUDIO_EXTENSIONS = {
    ".mp3",
    ".wav",
    ".ogg",
    ".flac",
    ".m4a",
    ".aac",
    ".opus",
}


# =========================================================
# DETECTORS (lazy-initialized so missing optional API keys
# only affect the endpoint that uses them, not app startup)
# =========================================================

_image_detector: Optional[HiveImageDetector] = None
_video_detector: Optional[HiveVideoDetector] = None
_audio_detector: Optional[ModulateAudioDetector] = None


def _get_detector(kind: str):
    global _image_detector, _video_detector, _audio_detector
    try:
        if kind == "image":
            if _image_detector is None:
                _image_detector = HiveImageDetector()
            return _image_detector
        if kind == "video":
            if _video_detector is None:
                _video_detector = HiveVideoDetector()
            return _video_detector
        if kind == "audio":
            if _audio_detector is None:
                _audio_detector = ModulateAudioDetector()
            return _audio_detector
    except ValueError as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Deepfake {kind} detector is not configured: {exc}",
        ) from exc
    raise ValueError(f"Unknown detector kind: {kind}")


# =========================================================
# HEALTH
# =========================================================

@router.get("/health")
def health():

    print(
        "[DEEPFAKE] /health CALLED",
        flush=True,
    )

    return {
        "status": "Backend Working",
        "image_detector": "Hive AI",
        "video_detector": "Hive AI",
        "audio_detector": "Modulate AI",
    }


# =========================================================
# TEST ENDPOINT
# =========================================================

@router.get("/test")
def test():

    print(
        "[DEEPFAKE] /test CALLED",
        flush=True,
    )

    return {
        "success": True,
        "message": "Deepfake route is reachable",
    }


# =========================================================
# MAIN ANALYZE ENDPOINT
# =========================================================

@router.post("/analyze")
async def analyze_deepfake(

    file: UploadFile = File(...),

    detection_type: str = Form(...),

):

    request_id = str(uuid.uuid4())

    start_time = time.time()

    filepath = None

    print("", flush=True)
    print("=" * 80, flush=True)
    print(
        f"[DEEPFAKE] ANALYZE REQUEST RECEIVED",
        flush=True,
    )
    print(
        f"[DEEPFAKE] Request ID: {request_id}",
        flush=True,
    )
    print(
        f"[DEEPFAKE] Filename: {file.filename}",
        flush=True,
    )
    print(
        f"[DEEPFAKE] Content-Type: {file.content_type}",
        flush=True,
    )
    print(
        f"[DEEPFAKE] Detection Type RAW: {detection_type}",
        flush=True,
    )
    print("=" * 80, flush=True)


    try:

        # =================================================
        # DETECTION TYPE
        # =================================================

        detection_type = (
            detection_type
            .lower()
            .strip()
        )

        print(
            f"[DEEPFAKE] Detection Type NORMALIZED: "
            f"{detection_type}",
            flush=True,
        )


        if detection_type not in {
            "image",
            "video",
            "audio",
        }:

            print(
                "[DEEPFAKE] ERROR: Invalid detection type",
                flush=True,
            )

            raise HTTPException(
                status_code=400,
                detail=(
                    "Invalid detection type. "
                    "Use image, video, or audio."
                ),
            )


        # =================================================
        # FILE VALIDATION
        # =================================================

        if not file.filename:

            print(
                "[DEEPFAKE] ERROR: No filename",
                flush=True,
            )

            raise HTTPException(
                status_code=400,
                detail="No file selected.",
            )


        extension = os.path.splitext(
            file.filename
        )[1].lower()


        print(
            f"[DEEPFAKE] Extension: {extension}",
            flush=True,
        )


        # =================================================
        # VALIDATE EXTENSION
        # =================================================

        if detection_type == "image":

            if extension not in IMAGE_EXTENSIONS:

                raise HTTPException(
                    status_code=400,
                    detail="Invalid image format.",
                )


        elif detection_type == "video":

            if extension not in VIDEO_EXTENSIONS:

                print(
                    "[DEEPFAKE] ERROR: Invalid video extension",
                    flush=True,
                )

                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Invalid video format. "
                        "Use MP4, MOV, AVI, MKV, or WEBM."
                    ),
                )


        elif detection_type == "audio":

            if extension not in AUDIO_EXTENSIONS:

                print(
                    "[DEEPFAKE] ERROR: Invalid audio extension",
                    flush=True,
                )

                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Invalid audio format. "
                        "Use MP3, WAV, OGG, FLAC, M4A, AAC, or OPUS."
                    ),
                )


        # =================================================
        # CREATE TEMP FILE
        # =================================================

        filename = (
            f"{uuid.uuid4()}"
            f"{extension}"
        )

        filepath = os.path.join(
            UPLOAD_DIR,
            filename,
        )


        print(
            f"[DEEPFAKE] Saving uploaded file...",
            flush=True,
        )

        print(
            f"[DEEPFAKE] Temporary path: {filepath}",
            flush=True,
        )


        # =================================================
        # SAVE FILE
        # =================================================

        with open(
            filepath,
            "wb",
        ) as buffer:

            shutil.copyfileobj(
                file.file,
                buffer,
            )


        file_size = os.path.getsize(
            filepath
        )


        print(
            f"[DEEPFAKE] File saved successfully",
            flush=True,
        )

        print(
            f"[DEEPFAKE] File size: {file_size} bytes",
            flush=True,
        )


        # =================================================
        # IMAGE
        # =================================================

        if detection_type == "image":

            print("", flush=True)
            print(
                "[DEEPFAKE] >>> IMAGE PROCESSING",
                flush=True,
            )

            print(
                "[DEEPFAKE] Provider: Hive AI",
                flush=True,
            )

            print(
                "[DEEPFAKE] Calling Hive detector...",
                flush=True,
            )


            result = await _get_detector("image").analyze(
                filepath
            )


            print(
                "[DEEPFAKE] Hive detector returned",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Hive result: {result}",
                flush=True,
            )


            if not isinstance(result, dict):

                raise Exception(
                    "Hive returned invalid result."
                )


            result["detection_type"] = "image"
            result["provider"] = "Hive AI"


            print(
                "[DEEPFAKE] <<< IMAGE PROCESSING COMPLETE",
                flush=True,
            )

            return result


        # =================================================
        # VIDEO
        # =================================================

        elif detection_type == "video":

            print("", flush=True)
            print(
                "[DEEPFAKE] >>> VIDEO PROCESSING",
                flush=True,
            )

            print(
                "[DEEPFAKE] Provider: Hive AI",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Video file: {filepath}",
                flush=True,
            )

            print(
                "[DEEPFAKE] Calling Hive AI detector...",
                flush=True,
            )


            result = await _get_detector("video").analyze(
                filepath
            )


            print(
                "[DEEPFAKE] Hive AI detector returned",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Hive AI raw/normalized result: {result}",
                flush=True,
            )


            if not isinstance(result, dict):

                raise Exception(
                    "Hive AI returned invalid result."
                )


            result["detection_type"] = "video"
            result["provider"] = "Hive AI"


            print(
                "[DEEPFAKE] <<< VIDEO PROCESSING COMPLETE",
                flush=True,
            )


            return result


        # =================================================
        # AUDIO
        # =================================================

        elif detection_type == "audio":

            print("", flush=True)
            print(
                "[DEEPFAKE] >>> AUDIO PROCESSING",
                flush=True,
            )

            print(
                "[DEEPFAKE] Provider: Modulate AI",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Audio file: {filepath}",
                flush=True,
            )

            print(
                "[DEEPFAKE] Calling Modulate AI detector...",
                flush=True,
            )


            result = await _get_detector("audio").analyze(
                filepath
            )


            print(
                "[DEEPFAKE] Modulate AI detector returned",
                flush=True,
            )

            print(
                f"[DEEPFAKE] Modulate result: {result}",
                flush=True,
            )


            if not isinstance(result, dict):

                raise Exception(
                    "Modulate AI returned invalid result."
                )


            result["detection_type"] = "audio"
            result["provider"] = "Modulate AI"


            print(
                "[DEEPFAKE] <<< AUDIO PROCESSING COMPLETE",
                flush=True,
            )


            return result


    except HTTPException:

        print(
            "[DEEPFAKE] HTTPException occurred",
            flush=True,
        )

        raise


    except Exception as e:

        print("", flush=True)
        print("=" * 80, flush=True)
        print(
            "[DEEPFAKE] !!! ANALYSIS ERROR !!!",
            flush=True,
        )
        print(
            f"[DEEPFAKE] Request ID: {request_id}",
            flush=True,
        )
        print(
            f"[DEEPFAKE] Error Type: {type(e).__name__}",
            flush=True,
        )
        print(
            f"[DEEPFAKE] Error: {e}",
            flush=True,
        )

        print(
            "[DEEPFAKE] Full traceback:",
            flush=True,
        )

        traceback.print_exc()

        print("=" * 80, flush=True)

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


    finally:

        processing_time = (
            time.time() - start_time
        ) * 1000


        print(
            f"[DEEPFAKE] Processing time: "
            f"{processing_time:.2f} ms",
            flush=True,
        )


        if filepath and os.path.exists(filepath):

            try:

                os.remove(filepath)

                print(
                    f"[DEEPFAKE] Deleted temporary file: "
                    f"{filepath}",
                    flush=True,
                )

            except Exception as e:

                print(
                    f"[DEEPFAKE] Could not delete temporary file: "
                    f"{e}",
                    flush=True,
                )'''