from PIL import Image

def analyze_metadata(image_path):

    try:
        image = Image.open(image_path)

        exif = image.getexif()

        return {
            "has_metadata": len(exif) > 0,
            "metadata_count": len(exif)
        }

    except Exception:

        return {
            "has_metadata": False,
            "metadata_count": 0
        }