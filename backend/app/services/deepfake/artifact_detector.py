import cv2
import numpy as np

def analyze_artifacts(image_path):

    image = cv2.imread(image_path)

    gray = cv2.cvtColor(
        image,
        cv2.COLOR_BGR2GRAY
    )

    noise = np.std(gray)

    return {
        "noise_level": float(noise)
    }