"""
Music / Speech / Singing classifier using YAMNet.

WHY THIS EXISTS:
Modulate's voice-deepfake model is trained on spoken
conversation. Testing showed it produces borderline, close-to-
50/50 verdicts on singing (autotune, reverb, and studio
production resemble synthetic-voice artifacts to a model that's
never been calibrated on music). Rather than trusting Modulate's
verdict blindly on non-speech audio, this classifier runs
alongside it to say "this segment is mostly music" or "this
segment is mostly speech/singing" — that classification is then
used (in modulate_audio_service.py) to decide how much weight a
given frame's deepfake verdict should carry.

WHY YAMNet SPECIFICALLY:
It's Google's own pretrained audio-event model (521 AudioSet
classes, including "Speech", "Music", and "Singing" directly —
not inferred from signal-processing heuristics). It runs fully
locally after a one-time ~15MB download, so unlike every other
provider integrated this session (SightEngine, Eden AI, Reality
Defender), it can't hit a quota, go down, or need an API key.

SETUP REQUIRED:
    pip install tensorflow tensorflow_hub librosa soundfile

First run needs internet access to download the YAMNet model
from TensorFlow Hub (cached afterward — subsequent runs work
fully offline).
"""

import csv
from typing import Dict, List, Tuple

import numpy as np


# Lazy imports — tensorflow/tensorflow_hub are heavy, so they're
# only imported when this classifier is actually used, not at
# module load time (keeps startup fast if this file is imported
# but never instantiated, and gives a clearer error if the
# packages aren't installed).
_tf = None
_hub = None


def _lazy_import_tf():

    global _tf, _hub

    if _tf is None:

        try:
            import tensorflow as tf
        except ImportError as exc:
            raise ImportError(
                "Failed to import tensorflow. Install with:\n"
                "  pip install tensorflow tensorflow_hub librosa soundfile\n"
                f"Underlying error: {exc}"
            ) from exc

        try:
            import tensorflow_hub as hub
        except ImportError as exc:
            raise ImportError(
                "tensorflow imported fine, but tensorflow_hub "
                "failed to import — this is likely a version "
                "conflict rather than a missing package (pip "
                "reported it as already installed). The actual "
                f"underlying error is: {exc!r}"
            ) from exc

        _tf = tf
        _hub = hub

    return _tf, _hub


# =============================================================
# AUDIOSET CLASS GROUPS
#
# YAMNet returns a score for all 521 AudioSet classes on every
# call. These are the specific class names (exact AudioSet
# ontology strings) grouped into the three buckets this project
# cares about. If YAMNet's class map ever uses slightly
# different wording, update these lists — everything else
# adapts automatically.
# =============================================================

SPEECH_CLASS_NAMES = {
    "Speech",
    "Conversation",
    "Narration, monologue",
    "Male speech, man speaking",
    "Female speech, woman speaking",
    "Child speech, kid speaking",
    "Babbling",
}

MUSIC_CLASS_NAMES = {
    "Music",
}

SINGING_CLASS_NAMES = {
    "Singing",
    "Choir",
    "Chant",
    "A capella",
    "Vocal music",
    "Humming",
}


class MusicSpeechClassifier:
    """
    Wraps YAMNet to classify a mono 16kHz waveform (or a short
    segment of one) into speech / music / singing scores.

    Usage:
        classifier = MusicSpeechClassifier()
        result = classifier.classify_waveform(waveform_16k_mono)
        # result = {
        #     "speech_score": 0.82,
        #     "music_score": 0.05,
        #     "singing_score": 0.01,
        #     "top_class": "Speech",
        #     "top_score": 0.82,
        #     "content_type": "speech",
        # }
    """

    MODEL_URL = "https://tfhub.dev/google/yamnet/1"

    # Below this, none of the three buckets are considered
    # confidently present — content_type falls back to
    # "uncertain" rather than forcing a guess.
    MIN_CONFIDENT_SCORE = 0.15

    def __init__(self) -> None:

        tf, hub = _lazy_import_tf()

        print("[MusicSpeechClassifier] Loading YAMNet model...")

        self._model = hub.load(self.MODEL_URL)

        class_map_path = self._model.class_map_path().numpy()

        self._class_names = self._load_class_names(class_map_path)

        self._speech_indices = self._indices_for(
            SPEECH_CLASS_NAMES
        )
        self._music_indices = self._indices_for(
            MUSIC_CLASS_NAMES
        )
        self._singing_indices = self._indices_for(
            SINGING_CLASS_NAMES
        )

        print(
            "[MusicSpeechClassifier] Ready "
            f"({len(self._class_names)} classes loaded)"
        )

    @staticmethod
    def _load_class_names(class_map_csv_path) -> List[str]:

        tf, _ = _lazy_import_tf()

        class_names = []

        with tf.io.gfile.GFile(class_map_csv_path) as csvfile:

            reader = csv.DictReader(csvfile)

            for row in reader:
                class_names.append(row["display_name"])

        return class_names

    def _indices_for(self, names: set) -> List[int]:

        return [
            i
            for i, name in enumerate(self._class_names)
            if name in names
        ]

    def classify_waveform(
        self,
        waveform: np.ndarray,
    ) -> Dict[str, object]:
        """
        waveform: 1-D float32 numpy array, mono, 16kHz,
        values in [-1, 1] (exactly what librosa.load(sr=16000)
        produces).
        """

        if waveform is None or len(waveform) == 0:

            return {
                "speech_score": 0.0,
                "music_score": 0.0,
                "singing_score": 0.0,
                "top_class": "Silence",
                "top_score": 0.0,
                "content_type": "uncertain",
            }

        scores, _embeddings, _spectrogram = self._model(waveform)

        # scores: [num_internal_frames, 521] — YAMNet slices the
        # input into its own ~0.96s internal frames. Average
        # across time to get one score per class for this whole
        # segment.
        mean_scores = np.mean(scores.numpy(), axis=0)

        speech_score = float(
            np.max(mean_scores[self._speech_indices])
            if self._speech_indices
            else 0.0
        )

        music_score = float(
            np.max(mean_scores[self._music_indices])
            if self._music_indices
            else 0.0
        )

        singing_score = float(
            np.max(mean_scores[self._singing_indices])
            if self._singing_indices
            else 0.0
        )

        top_index = int(np.argmax(mean_scores))

        top_class = self._class_names[top_index]

        top_score = float(mean_scores[top_index])

        content_type = self._classify_content_type(
            speech_score, music_score, singing_score
        )

        return {
            "speech_score": round(speech_score, 4),
            "music_score": round(music_score, 4),
            "singing_score": round(singing_score, 4),
            "top_class": top_class,
            "top_score": round(top_score, 4),
            "content_type": content_type,
        }

    def _classify_content_type(
        self,
        speech_score: float,
        music_score: float,
        singing_score: float,
    ) -> str:
        """
        Returns one of: "speech", "singing", "music", "uncertain".

        Ordering matters: singing is checked before pure music,
        since a segment can score moderately on both, and singing
        (a voice is present) is the more informative bucket for
        deepfake-voice purposes.
        """

        if (
            speech_score < self.MIN_CONFIDENT_SCORE
            and music_score < self.MIN_CONFIDENT_SCORE
            and singing_score < self.MIN_CONFIDENT_SCORE
        ):
            return "uncertain"

        if singing_score >= self.MIN_CONFIDENT_SCORE and (
            singing_score >= music_score
            or singing_score >= speech_score
        ):
            return "singing"

        if speech_score >= music_score:
            return "speech"

        return "music"