"""
Keeps the original image / video / audio file of each deepfake analysis
so the History page can show or play it later.

Files are stored in  backend/media/<user_id>/<random>.<ext>
and only the relative path is saved in the database.
"""

import os
import shutil
import uuid
from typing import Optional


# backend/app/media_storage.py  ->  backend/media
_BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

MEDIA_DIR = os.path.join(_BACKEND_DIR, "media")

os.makedirs(MEDIA_DIR, exist_ok=True)


def store_media(
    source_path: str,
    user_id,
    extension: str,
    content_type: Optional[str],
    original_name: Optional[str],
) -> dict:
    """Copy the analyzed file into permanent storage.

    Returns the fields to store alongside the analysis result.
    """

    user_dir = os.path.join(MEDIA_DIR, str(user_id))
    os.makedirs(user_dir, exist_ok=True)

    stored_name = f"{uuid.uuid4()}{extension}"

    shutil.copy2(source_path, os.path.join(user_dir, stored_name))

    return {
        "media_path": f"{user_id}/{stored_name}",
        "media_content_type": content_type or "application/octet-stream",
        "original_filename": original_name,
    }


def resolve_media_path(relative_path: str) -> Optional[str]:
    """Absolute path of a stored file, or None if it is missing/unsafe."""

    base = os.path.abspath(MEDIA_DIR)

    absolute = os.path.abspath(os.path.join(base, relative_path))

    # Block path traversal such as "../../secret.txt"
    if not absolute.startswith(base + os.sep):
        return None

    return absolute if os.path.isfile(absolute) else None


def delete_media(relative_path: Optional[str]) -> None:
    """Best-effort removal of a stored file."""

    if not relative_path:
        return

    path = resolve_media_path(relative_path)

    if path:
        try:
            os.remove(path)
        except OSError:
            pass