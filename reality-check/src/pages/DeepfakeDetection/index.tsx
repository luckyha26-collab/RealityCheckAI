import { useState } from "react";
import axios from "axios";

import DetectionTabs from "./components/DetectionTabs";
import UploadPanel from "./components/UploadPanel";
import ResultPanel from "./components/ResultPanel";

import {
  analyzeDeepfake,
  type DeepfakeResponse,
} from "../../services/deepfakeService";

type DetectionType = "image" | "video" | "audio";

interface AnalysisResult {
  verdict: "fake" | "real" | "suspicious" | "unknown";
  confidence: number;
  findings: string[];
  recommendation: string;
}

const DeepfakeDetection = () => {
  const [selected, setSelected] =
    useState<DetectionType>("video");

  const [file, setFile] =
    useState<File | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [result, setResult] =
    useState<AnalysisResult | null>(null);

  // =========================================================
  // NORMALIZE VERDICT
  // =========================================================

  const normalizeVerdict = (
    value: unknown
  ): AnalysisResult["verdict"] => {
    const verdict =
      String(value ?? "")
        .toLowerCase()
        .trim();

    if (
      verdict === "fake" ||
      verdict === "deepfake" ||
      verdict === "ai" ||
      verdict === "synthetic" ||
      verdict === "manipulated"
    ) {
      return "fake";
    }

    if (
      verdict === "real" ||
      verdict === "authentic" ||
      verdict === "human"
    ) {
      return "real";
    }

    if (
      verdict === "suspicious" ||
      verdict === "uncertain"
    ) {
      return "suspicious";
    }

    return "unknown";
  };

  // =========================================================
  // NUMBER HELPER
  // =========================================================

  const toNumber = (
    value: unknown,
    fallback = 0
  ): number => {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return fallback;
    }

    return Math.min(
      Math.max(number, 0),
      100
    );
  };

  // =========================================================
  // FINDINGS HELPER
  // =========================================================

  const buildFindings = (
    response: DeepfakeResponse
  ): string[] => {
    const findings: string[] = [];

    // -------------------------------------------------------
    // Existing backend findings
    // -------------------------------------------------------

    if (
      Array.isArray(response.findings)
    ) {
      findings.push(
        ...response.findings
          .filter(
            (item): item is string =>
              typeof item === "string" &&
              item.trim().length > 0
          )
          .map((item) => item.trim())
      );
    }

    // -------------------------------------------------------
    // Gemini reasons
    // -------------------------------------------------------

    const responseWithGemini = response as unknown as {
      reasons?: unknown;
    };

    if (
      Array.isArray(
        responseWithGemini.reasons
      )
    ) {
      for (
        const reason of responseWithGemini.reasons
      ) {
        if (
          typeof reason === "string" &&
          reason.trim().length > 0
        ) {
          findings.push(
            reason.trim()
          );
        }
      }
    }

    // -------------------------------------------------------
    // Feedback
    // -------------------------------------------------------

    if (
      typeof response.feedback ===
        "string" &&
      response.feedback.trim()
    ) {
      findings.push(
        `Feedback: ${response.feedback.trim()}`
      );
    }

    // -------------------------------------------------------
    // Fake probability
    // -------------------------------------------------------

    const fakeProbability =
      response.fake_probability;

    if (
      fakeProbability !== undefined &&
      fakeProbability !== null
    ) {
      const exists = findings.some(
        (finding) =>
          finding
            .toLowerCase()
            .startsWith(
              "ai probability:"
            ) ||
          finding
            .toLowerCase()
            .startsWith(
              "fake probability:"
            )
      );

      if (!exists) {
        findings.push(
          `AI Probability: ${toNumber(
            fakeProbability
          ).toFixed(2)}%`
        );
      }
    }

    // -------------------------------------------------------
    // Real probability
    // -------------------------------------------------------

    const realProbability =
      response.real_probability;

    if (
      realProbability !== undefined &&
      realProbability !== null
    ) {
      const exists = findings.some(
        (finding) =>
          finding
            .toLowerCase()
            .startsWith(
              "human probability:"
            ) ||
          finding
            .toLowerCase()
            .startsWith(
              "real probability:"
            )
      );

      if (!exists) {
        findings.push(
          `Human Probability: ${toNumber(
            realProbability
          ).toFixed(2)}%`
        );
      }
    }

    // -------------------------------------------------------
    // Image information
    // -------------------------------------------------------

    if (response.resolution) {
      findings.push(
        `Resolution: ${response.resolution}`
      );
    }

    if (
      response.blur_score !== undefined &&
      response.blur_score !== null
    ) {
      findings.push(
        `Image Quality Score: ${response.blur_score}`
      );
    }

    if (
      response.brightness !== undefined &&
      response.brightness !== null
    ) {
      findings.push(
        `Brightness: ${response.brightness}`
      );
    }

    // -------------------------------------------------------
    // Remove duplicates
    // -------------------------------------------------------

    return Array.from(
      new Set(findings)
    );
  };

  // =========================================================
  // RECOMMENDATION
  // =========================================================

  const getRecommendation = (
    verdict: AnalysisResult["verdict"],
    confidence: number,
    detectionType: DetectionType
  ): string => {
    const highConfidence =
      confidence >= 75;

    if (
      detectionType === "video" ||
      detectionType === "image"
    ) {
      if (verdict === "fake") {
        if (highConfidence) {
          return (
            "The media shows strong indicators of AI-generated, " +
            "synthetic, or manipulated content. Treat it as " +
            "potentially fake and verify the original source " +
            "before trusting or sharing it."
          );
        }

        return (
          "The media contains possible indicators of manipulation " +
          "or AI generation. Verify the original source before " +
          "relying on or sharing this content."
        );
      }

      if (verdict === "suspicious") {
        return (
          "The media contains suspicious authenticity indicators. " +
          "Additional source and frame-level verification is " +
          "recommended before trusting or distributing it."
        );
      }

      if (verdict === "real") {
        if (highConfidence) {
          return (
            "The media appears authentic based on the analyzed " +
            "content. No strong deepfake indicators were identified. " +
            "However, this AI assessment is not forensic proof."
          );
        }

        return (
          "The media appears mostly authentic, but the confidence " +
          "level is limited. Verify the original source and context " +
          "before relying on it for important decisions."
        );
      }
    }

    if (detectionType === "audio") {
      if (verdict === "fake") {
        return (
          "The audio shows possible indicators of AI-generated " +
          "or manipulated speech. Independently verify the speaker " +
          "before trusting important information in the recording."
        );
      }

      if (verdict === "suspicious") {
        return (
          "The audio contains unusual characteristics that require " +
          "additional verification before it should be considered " +
          "authentic."
        );
      }

      if (verdict === "real") {
        return (
          "The audio appears consistent with natural speech based " +
          "on this AI analysis. This result is not forensic proof, " +
          "so verify the original recording when accuracy matters."
        );
      }
    }

    return (
      "The analysis could not produce a sufficiently reliable " +
      "classification. Please try another file or verify the " +
      "content using its original source."
    );
  };

  // =========================================================
  // FILTER FINDINGS
  // =========================================================

  const filterFindings = (
    findings: string[]
  ): string[] => {
    return findings.filter(
      (finding) => {
        const text =
          finding.toLowerCase();

        return (
          !text.includes(
            "sightengine"
          ) &&
          !text.includes(
            "reality defender"
          ) &&
          !text.includes(
            "gemini api"
          ) &&
          !text.includes(
            "api key"
          ) &&
          !text.includes(
            "request id"
          ) &&
          !text.includes(
            "http status"
          )
        );
      }
    );
  };

  // =========================================================
  // ANALYZE
  // =========================================================

  const analyze = async () => {
    if (!file) {
      alert(
        "Please upload a file first."
      );
      return;
    }

    try {
      setLoading(true);
      setResult(null);

      console.log(
        "Detection Type:",
        selected
      );

      console.log(
        "Sending File:",
        file.name
      );

      // -----------------------------------------------------
      // BACKEND REQUEST
      // -----------------------------------------------------

      const response =
        await analyzeDeepfake(
          file,
          selected
        );

      console.log(
        "API Response:",
        response
      );

      // -----------------------------------------------------
      // IMPORTANT:
      // Do NOT cast response to another DeepfakeResponse type.
      // We use the actual service response type.
      // -----------------------------------------------------

      const backendResponse =
        response;

      // -----------------------------------------------------
      // VERDICT
      // -----------------------------------------------------

      const responseWithGemini =
        backendResponse as unknown as {
          verdict?: unknown;
          prediction?: unknown;
          confidence?: unknown;
          fake_probability?: unknown;
          real_probability?: unknown;
          reasons?: unknown;
          recommendation?: unknown;
        };

      const rawVerdict =
        responseWithGemini.verdict ??
        responseWithGemini.prediction;

      let verdict =
        normalizeVerdict(
          rawVerdict
        );

      // -----------------------------------------------------
      // CONFIDENCE
      // -----------------------------------------------------

      let confidence =
        toNumber(
          responseWithGemini.confidence
        );

      // -----------------------------------------------------
      // If Gemini provides probabilities but confidence
      // is missing, calculate confidence from the strongest
      // probability.
      // -----------------------------------------------------

      const fakeProbability =
        responseWithGemini.fake_probability;

      const realProbability =
        responseWithGemini.real_probability;

      if (
        confidence === 0 &&
        (
          fakeProbability !== undefined ||
          realProbability !== undefined
        )
      ) {
        const fake =
          toNumber(
            fakeProbability
          );

        const real =
          toNumber(
            realProbability
          );

        confidence =
          Math.max(
            fake,
            real
          );
      }

      // -----------------------------------------------------
      // If verdict is missing, derive it from probabilities.
      // -----------------------------------------------------

      if (
        verdict === "unknown" &&
        (
          fakeProbability !== undefined ||
          realProbability !== undefined
        )
      ) {
        const fake =
          toNumber(
            fakeProbability
          );

        const real =
          toNumber(
            realProbability
          );

        if (
          fake >= 70 &&
          fake > real
        ) {
          verdict = "fake";
        } else if (
          real >= 70 &&
          real > fake
        ) {
          verdict = "real";
        } else if (
          fake > real
        ) {
          verdict = "suspicious";
        } else if (
          real > fake
        ) {
          verdict = "suspicious";
        }
      }

      // -----------------------------------------------------
      // FINDINGS
      // -----------------------------------------------------

      let findings =
        buildFindings(
          backendResponse
        );

      findings =
        filterFindings(
          findings
        );

      // -----------------------------------------------------
      // GEMINI REASONS
      // -----------------------------------------------------

      if (
        Array.isArray(
          responseWithGemini.reasons
        )
      ) {
        for (
          const reason of responseWithGemini.reasons
        ) {
          if (
            typeof reason ===
              "string" &&
            reason.trim()
          ) {
            const exists =
              findings.some(
                (finding) =>
                  finding ===
                  reason.trim()
              );

            if (!exists) {
              findings.push(
                reason.trim()
              );
            }
          }
        }
      }

      // -----------------------------------------------------
      // RECOMMENDATION
      // -----------------------------------------------------

      const backendRecommendation =
        typeof responseWithGemini.recommendation ===
          "string"
          ? responseWithGemini.recommendation.trim()
          : "";

      const recommendation =
        backendRecommendation ||
        getRecommendation(
          verdict,
          confidence,
          selected
        );

      // -----------------------------------------------------
      // FINAL RESULT
      // -----------------------------------------------------

      const formattedResult: AnalysisResult = {
        verdict,

        confidence,

        findings,

        recommendation,
      };

      console.log(
        "Formatted Result:",
        formattedResult
      );

      setResult(
        formattedResult
      );
    } catch (error) {
      console.error(
        "Deepfake Analysis Error:",
        error
      );

      if (
        axios.isAxiosError(error)
      ) {
        const status =
          error.response?.status;

        const detail =
          error.response?.data?.detail;

        if (status === 413) {
          alert(
            detail ||
              "The uploaded file is too large."
          );
        } else {
          alert(
            detail ||
              "Analysis failed. Please try again."
          );
        }
      } else {
        alert(
          "Unable to connect to the backend. " +
            "Please make sure the backend is running."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // UI
  // =========================================================

  return (
    <div className="space-y-8">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div>
        <h1 className="text-3xl font-bold text-purple-50">
          Deepfake Detection
        </h1>

        <p className="mt-2 text-purple-200/60">
          Analyze images, videos, and audio for
          possible AI-generated or manipulated content.
        </p>
      </div>

      {/* =====================================================
          DETECTION TABS
      ===================================================== */}

      <DetectionTabs
        selected={selected}
        onChange={(type) => {
          setSelected(
            type as DetectionType
          );

          setFile(null);
          setResult(null);
        }}
      />

      {/* =====================================================
          MAIN GRID
      ===================================================== */}

      <div className="grid gap-8 lg:grid-cols-2">

        <UploadPanel
          detectionType={selected}
          file={file}
          setFile={setFile}
          onAnalyze={analyze}
          loading={loading}
        />

        <ResultPanel
          loading={loading}
          result={result}
        />

      </div>
    </div>
  );
};

export default DeepfakeDetection;