import cv2
import mediapipe as mp

mp_face = mp.solutions.face_detection

def analyze_face(image_path):

    image = cv2.imread(image_path)

    if image is None:
        return {
            "faces": 0
        }

    rgb = cv2.cvtColor(
        image,
        cv2.COLOR_BGR2RGB
    )

    with mp_face.FaceDetection(
        model_selection=1,
        min_detection_confidence=0.5
    ) as detector:

        result = detector.process(rgb)

    count = 0

    if result.detections:
        count = len(result.detections)

    return {
        "faces": count
    }