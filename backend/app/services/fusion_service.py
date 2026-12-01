"""
Image detection fusion layer.

Combines raw results from multiple providers (AI or Not +
Reality Defender) into a single verdict, instead of trusting
either provider's binary status/verdict label alone.

WHY THIS EXISTS:
Testing showed Reality Defender's ensemble can call a known-fake
image "AUTHENTIC" with a low score, even though individual
sub-models within its own ensemble sometimes show elevated
scores. Trusting a single provider's binary status throws that
signal away. This module ignores each provider's own binary
verdict entirely for the final decision and instead thresholds
the raw combined fake-probability score directly — so e.g. a
combined manipulation score of 91-95% is always classified as
Fake, even if one provider's own status field said otherwise.

PROVIDER HISTORY:
SightEngine was originally the second provider alongside Reality
Defender, but its free tier (500 ops/day, 2,000/month) ran out
during testing. Replaced with AI or Not, which has a separate
free tier (20 image checks/month) and returns a dedicated
deepfake-specific confidence score in addition to a general
AI-generation score.

TUNING:
The thresholds and weights below are starting points, not
proven-optimal values. If you build a labeled test set (a
folder of known real/fake images), you can tune FAKE_THRESHOLD,
SUSPICIOUS_THRESHOLD, and the provider weights against actual
precision/recall on your data rather than guessing.
"""

from typing import Any, Dict, List, Optional


# =============================================================
# CONFIGURATION
# =============================================================

# Weight given to each provider's fake_probability when
# combining them. Equal weight by default since neither
# provider has been proven more reliable on your data yet.
AIORNOT_WEIGHT = 0.5
REALITYDEFENDER_WEIGHT = 0.5

# Combined fake-probability thresholds (0-100). The final
# verdict is decided ONLY from these thresholds against the
# raw combined score — never from either provider's own status
# label. This is deliberate: it's what makes a 91-95%
# manipulation score always come out as "Fake", regardless of
# what Reality Defender's own status field says.
FAKE_THRESHOLD = 60.0
SUSPICIOUS_THRESHOLD = 30.0

# If any individual Reality Defender sub-model (other than the
# ensemble model itself) reports a fake score at or above this,
# it's called out as a finding even if the overall verdict
# doesn't change. The ensemble model's own name is excluded
# from this check since it's already reflected in fake_probability.
SUBMODEL_ELEVATED_THRESHOLD = 35.0
ENSEMBLE_MODEL_NAME_HINT = "ensemble"

# If the two providers' fake_probability values differ by at
# least this many percentage points, they're flagged as
# disagreeing in the findings.
DISAGREEMENT_THRESHOLD = 40.0


# =============================================================
# HELPERS
# =============================================================

def _safe_float(value: Any, default: float = 0.0) -> float:

    try:
        return float(value)

    except (TypeError, ValueError):
        return default


def _clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:

    return max(low, min(high, value))


# =============================================================
# COMBINE
# =============================================================

def combine_image_results(
    aiornot_result: Optional[Dict[str, Any]],
    realitydefender_result: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Combine AI or Not and Reality Defender results for the
    same image into a single fused verdict.

    Either argument may be None if that provider's call failed —
    the fusion falls back to whichever provider actually
    returned a result, and notes the missing provider in
    findings rather than failing outright.

    IMPORTANT: neither provider's own "prediction"/"status"
    field is used to decide the final verdict below. Only the
    raw fake_probability score, thresholded directly, decides
    Real / Suspicious / Fake.
    """

    findings: List[str] = []
    sources_used: List[str] = []

    # ---------------------------------------------------------
    # EXTRACT AI OR NOT
    # ---------------------------------------------------------

    aiornot_fake = None

    if isinstance(aiornot_result, dict):

        aiornot_fake = _safe_float(
            aiornot_result.get("fake_probability")
        )

        sources_used.append("AI or Not")

        findings.append(
            f"AI or Not: fake probability "
            f"{aiornot_fake:.2f}% "
            f"(AI-generated: "
            f"{_safe_float(aiornot_result.get('ai_generated_probability')):.2f}%, "
            f"deepfake: "
            f"{_safe_float(aiornot_result.get('deepfake_probability')):.2f}%)"
        )

    else:

        findings.append(
            "AI or Not: no result available "
            "(call failed or was skipped)"
        )

    # ---------------------------------------------------------
    # EXTRACT REALITY DEFENDER
    # ---------------------------------------------------------

    rd_fake = None

    if isinstance(realitydefender_result, dict):

        rd_fake = _safe_float(
            realitydefender_result.get("fake_probability")
        )

        rd_status = realitydefender_result.get("status", "UNKNOWN")

        sources_used.append("Reality Defender")

        findings.append(
            f"Reality Defender: status {rd_status} "
            f"(status is NOT used for the final verdict below — "
            f"only the raw score is), "
            f"fake probability {rd_fake:.2f}%"
        )

        # ---------------------------------------------------
        # CHECK INDIVIDUAL SUB-MODELS
        #
        # The ensemble's final status can mask a strong
        # signal from an individual model. Surface it.
        # ---------------------------------------------------

        models = realitydefender_result.get("models", [])

        if isinstance(models, list):

            for model in models:

                if not isinstance(model, dict):
                    continue

                model_name = str(model.get("name", "unknown"))

                if ENSEMBLE_MODEL_NAME_HINT in model_name.lower():
                    # Already reflected in rd_fake; skip to
                    # avoid double-counting.
                    continue

                model_score = model.get("score")

                if model_score is None:
                    continue

                model_score_pct = _safe_float(model_score) * 100

                if model_score_pct >= SUBMODEL_ELEVATED_THRESHOLD:

                    findings.append(
                        f"Note: sub-model '{model_name}' flagged "
                        f"elevated risk ({model_score_pct:.2f}%) "
                        f"even though the ensemble result was "
                        f"{rd_status}."
                    )

    else:

        findings.append(
            "Reality Defender: no result available "
            "(call failed or was skipped)"
        )

    # ---------------------------------------------------------
    # COMBINE SCORES
    # ---------------------------------------------------------

    if aiornot_fake is not None and rd_fake is not None:

        combined_fake = (
            aiornot_fake * AIORNOT_WEIGHT
            + rd_fake * REALITYDEFENDER_WEIGHT
        )

        if abs(aiornot_fake - rd_fake) >= DISAGREEMENT_THRESHOLD:

            findings.append(
                f"Providers disagree significantly "
                f"(AI or Not {aiornot_fake:.2f}% vs. "
                f"Reality Defender {rd_fake:.2f}%). "
                f"Treat this result with extra caution."
            )

    elif aiornot_fake is not None:

        combined_fake = aiornot_fake

        findings.append(
            "Verdict based on AI or Not only "
            "(Reality Defender unavailable)."
        )

    elif rd_fake is not None:

        combined_fake = rd_fake

        findings.append(
            "Verdict based on Reality Defender only "
            "(AI or Not unavailable)."
        )

    else:

        raise RuntimeError(
            "Fusion failed: neither AI or Not nor "
            "Reality Defender returned a usable result."
        )

    combined_fake = _clamp(combined_fake)
    combined_real = _clamp(100 - combined_fake)

    # ---------------------------------------------------------
    # FINAL VERDICT (three states, not forced binary)
    #
    # Decided ONLY from combined_fake vs. the thresholds above.
    # Neither provider's own status/prediction label is
    # consulted here.
    # ---------------------------------------------------------

    if combined_fake >= FAKE_THRESHOLD:

        prediction = "fake"

        confidence = combined_fake

    elif combined_fake >= SUSPICIOUS_THRESHOLD:

        prediction = "suspicious"

        confidence = combined_fake

    else:

        prediction = "real"

        confidence = combined_real

    findings.append(
        f"Combined fake probability: {combined_fake:.2f}% "
        f"(sources: {', '.join(sources_used)}) "
        f"\u2014 verdict decided from this score directly, "
        f"thresholds: suspicious \u2265{SUSPICIOUS_THRESHOLD:.0f}%, "
        f"fake \u2265{FAKE_THRESHOLD:.0f}%"
    )

    # ---------------------------------------------------------
    # RECOMMENDATION
    # ---------------------------------------------------------

    if prediction == "fake":

        recommendation = (
            "Multiple detection signals indicate this content "
            "is likely AI-generated or manipulated. Verify the "
            "original source before trusting it."
        )

    elif prediction == "suspicious":

        recommendation = (
            "Detection signals were mixed or moderate — this "
            "content could not be confidently classified as "
            "real or fake. Manual review is recommended before "
            "relying on it."
        )

    else:

        recommendation = (
            "No strong indicators of AI generation or "
            "manipulation were found. Independent verification "
            "is still recommended for important decisions."
        )

    return {
        "prediction": prediction,
        "confidence": round(confidence, 2),
        "fake_probability": round(combined_fake, 2),
        "real_probability": round(combined_real, 2),
        "detection_type": "image",
        "provider": "Fusion (AI or Not + Reality Defender)",
        "findings": findings,
        "recommendation": recommendation,
        "aiornot_raw": aiornot_result,
        "realitydefender_raw": realitydefender_result,
    }