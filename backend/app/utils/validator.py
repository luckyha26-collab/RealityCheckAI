from fastapi import UploadFile, HTTPException

ALLOWED_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".bmp"
}


def validate_image(file: UploadFile):

    filename = file.filename.lower()

    if not any(filename.endswith(ext) for ext in ALLOWED_EXTENSIONS):
        raise HTTPException(
            status_code=400,
            detail="Only JPG, JPEG, PNG and BMP images are allowed."
        )

    return True