import {
  BrainCircuit,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  LoaderCircle,
  Lightbulb,
  Sparkles,
  Shield,
} from "lucide-react";

interface Result {
  verdict: string;
  confidence: number;
  findings?: string[];
  recommendation?: string;
}

interface ResultPanelProps {
  loading: boolean;
  result: Result | null;
}

const ResultPanel = ({
  loading,
  result,
}: ResultPanelProps) => {
  // -----------------------------------------
  // EMPTY STATE
  // -----------------------------------------

  if (!loading && !result) {
    return (
      <div className="rounded-3xl border border-purple-500/20 bg-[#08111F]/80 p-8 shadow-xl shadow-purple-950/20 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10">
            <BrainCircuit
              size={28}
              className="text-purple-400"
            />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-purple-50">
              AI Analysis
            </h2>

            <p className="text-sm text-purple-200/60">
              Upload a file to begin analysis.
            </p>
          </div>
        </div>

        <div className="flex h-[620px] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-purple-500/20 bg-purple-500/5">
              <BrainCircuit
                size={48}
                className="text-purple-400/60"
              />
            </div>

            <h3 className="mt-6 text-xl font-semibold text-purple-50">
              Waiting for Analysis
            </h3>

            <p className="mt-3 leading-6 text-purple-200/60">
              Upload an image, video or audio file
              <br />
              and click Analyze to generate the report.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // -----------------------------------------
  // LOADING STATE
  // -----------------------------------------

  if (loading) {
    return (
      <div className="rounded-3xl border border-purple-500/20 bg-[#08111F]/80 p-8 shadow-xl shadow-purple-950/20 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10">
            <LoaderCircle
              size={28}
              className="animate-spin text-purple-400"
            />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-purple-50">
              AI Analysis
            </h2>

            <p className="text-sm text-purple-200/60">
              Processing your media...
            </p>
          </div>
        </div>

        <div className="mt-10">
          <div className="h-3 overflow-hidden rounded-full bg-purple-950/60">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-purple-500" />
          </div>

          <div className="mt-10 space-y-5">
            <div className="flex items-center gap-3 text-purple-200/60">
              <div className="h-2.5 w-2.5 rounded-full bg-green-400" />
              <span>Upload Complete</span>
            </div>

            <div className="flex items-center gap-3 text-purple-200/60">
              <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-purple-400" />
              <span>Extracting Media Features...</span>
            </div>

            <div className="flex items-center gap-3 text-purple-300/40">
              <div className="h-2.5 w-2.5 rounded-full bg-purple-950" />
              <span>Running AI Detection Model...</span>
            </div>

            <div className="flex items-center gap-3 text-purple-300/40">
              <div className="h-2.5 w-2.5 rounded-full bg-purple-950" />
              <span>Generating Analysis Report...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -----------------------------------------
  // NORMALIZE VERDICT
  // -----------------------------------------

  const rawVerdict =
    result?.verdict?.toLowerCase().trim() ||
    "unknown";

  // Accept common backend variations
  const verdict =
    rawVerdict === "fake" ||
    rawVerdict === "ai" ||
    rawVerdict === "deepfake"
      ? "fake"
      : rawVerdict === "real" ||
          rawVerdict === "authentic" ||
          rawVerdict === "human"
        ? "real"
        : rawVerdict === "suspicious"
          ? "suspicious"
          : "unknown";

  // -----------------------------------------
  // CONFIDENCE
  // -----------------------------------------

  const confidence = Math.min(
    Math.max(
      Number(result?.confidence) || 0,
      0
    ),
    100
  );

  const isFake = verdict === "fake";
  const isReal = verdict === "real";
  const isSuspicious =
    verdict === "suspicious";

  // -----------------------------------------
  // VERDICT CONFIGURATION
  // -----------------------------------------

  const verdictConfig = isFake
    ? {
        title: "Fake Content",
        label: "FAKE DETECTED",
        icon: ShieldAlert,

        border: "border-red-500/30",
        background: "bg-red-500/5",

        iconColor: "text-red-400",
        titleColor: "text-red-400",

        badge:
          "border-red-500/30 bg-red-500/10 text-red-300",

        progress: "bg-red-500",
        ring: "stroke-red-400",

        description:
          "The analysis detected indicators that suggest this content may be AI-generated, manipulated or synthetic.",
      }
    : isSuspicious
      ? {
          title: "Suspicious Content",
          label: "NEEDS VERIFICATION",
          icon: AlertTriangle,

          border: "border-yellow-500/30",
          background: "bg-yellow-500/5",

          iconColor: "text-yellow-400",
          titleColor: "text-yellow-400",

          badge:
            "border-yellow-500/30 bg-yellow-500/10 text-yellow-300",

          progress: "bg-yellow-500",
          ring: "stroke-yellow-400",

          description:
            "Some detected characteristics require additional verification before the content can be considered real.",
        }
      : isReal
        ? {
            title: "Real Content",
            label: "LIKELY REAL",
            icon: ShieldCheck,

            border: "border-emerald-500/30",
            background: "bg-emerald-500/5",

            iconColor: "text-emerald-400",
            titleColor: "text-emerald-400",

            badge:
              "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",

            progress: "bg-emerald-500",
            ring: "stroke-emerald-400",

            description:
              "The analysis did not identify strong indicators of AI generation or significant manipulation in this content.",
          }
        : {
            title: "Analysis Complete",
            label: "UNKNOWN",
            icon: Shield,

            border: "border-slate-500/30",
            background: "bg-slate-500/5",

            iconColor: "text-slate-400",
            titleColor: "text-slate-400",

            badge:
              "border-slate-500/30 bg-slate-500/10 text-slate-300",

            progress: "bg-slate-500",
            ring: "stroke-slate-400",

            description:
              "The analysis completed, but a definitive classification could not be determined.",
          };

  const VerdictIcon = verdictConfig.icon;

  // -----------------------------------------
  // FINDINGS
  // -----------------------------------------

  const findings =
    result?.findings?.filter(
      (finding) =>
        finding &&
        finding.trim().length > 0
    ) ?? [];

  // -----------------------------------------
  // KEYWORDS
  // -----------------------------------------

  const keywords = findings
    .filter(
      (finding) =>
        !finding
          .toLowerCase()
          .startsWith("feedback:")
    )
    .slice(0, 4)
    .map((finding) => {
      const cleaned = finding.replace(
        /^[^:]+:\s*/,
        ""
      );

      return cleaned.length > 28
        ? `${cleaned.slice(0, 28)}...`
        : cleaned;
    });

  if (keywords.length === 0) {
    keywords.push(
      isFake
        ? "AI Indicators"
        : isSuspicious
          ? "Review Required"
          : isReal
            ? "Natural Patterns"
            : "No Clear Signals"
    );
  }

  // -----------------------------------------
  // SCORES
  // -----------------------------------------

  const manipulationScore = isFake
    ? confidence
    : isSuspicious
      ? Math.max(confidence - 20, 40)
      : isReal
        ? Math.max(100 - confidence, 5)
        : 0;

  const authenticityScore = isReal
    ? confidence
    : isFake
      ? Math.max(100 - confidence, 5)
      : isSuspicious
        ? Math.max(100 - confidence, 30)
        : 0;

  // -----------------------------------------
  // SUMMARY
  // -----------------------------------------

  const feedbackFinding = findings.find(
    (finding) =>
      finding
        .toLowerCase()
        .startsWith("feedback:")
  );

  const analysisSummary =
    feedbackFinding?.replace(
      /^feedback:\s*/i,
      ""
    ) ||
    findings.slice(0, 2).join(" ") ||
    verdictConfig.description;

  // -----------------------------------------
  // RECOMMENDATION
  // -----------------------------------------

  const recommendation =
    result?.recommendation?.trim() ||
    "Review the analysis findings and verify the original source before making important decisions based on this content.";

  // -----------------------------------------
  // CIRCULAR PROGRESS
  // -----------------------------------------

  const radius = 52;

  const circumference =
    2 * Math.PI * radius;

  const dashOffset =
    circumference -
    (confidence / 100) * circumference;

  // -----------------------------------------
  // RESULT UI
  // -----------------------------------------

  return (
    <div className="rounded-3xl border border-purple-500/20 bg-[#08111F]/80 p-6 shadow-xl shadow-purple-950/20 backdrop-blur-xl sm:p-8">

      {/* TOP PREDICTION */}

      <div
        className={`rounded-3xl border p-6 sm:p-7 ${verdictConfig.border} ${verdictConfig.background}`}
      >
        <div className="flex items-start gap-4">

          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${verdictConfig.background} ${verdictConfig.iconColor}`}
          >
            <VerdictIcon size={28} />
          </div>

          <div className="min-w-0 flex-1">

            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-purple-200/60">
                AI Prediction
              </p>

              <span
                className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${verdictConfig.badge}`}
              >
                {verdictConfig.label}
              </span>
            </div>

            <h2
              className={`mt-3 text-3xl font-bold sm:text-4xl ${verdictConfig.titleColor}`}
            >
              {verdictConfig.title}
            </h2>

            <p className="mt-3 max-w-2xl leading-7 text-purple-200/60">
              {analysisSummary}
            </p>

          </div>
        </div>
      </div>

      {/* CONFIDENCE + STATUS */}

      <div className="mt-6 grid gap-6 md:grid-cols-2">

        {/* CONFIDENCE */}

        <div className="rounded-3xl border border-purple-500/20 bg-[#0B172A] p-6">

          <p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200/60">
            Confidence Level
          </p>

          <div className="mt-6 flex flex-col items-center">

            <div className="relative h-40 w-40">

              <svg
                className="-rotate-90"
                width="160"
                height="160"
              >

                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="transparent"
                  strokeWidth="10"
                  className="stroke-purple-950"
                />

                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="transparent"
                  strokeWidth="10"
                  strokeLinecap="round"
                  className={`${verdictConfig.ring} transition-all duration-1000`}
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />

              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">

                <span
                  className={`text-2xl font-bold ${verdictConfig.titleColor}`}
                >
                  {confidence.toFixed(1)}%
                </span>

              </div>

            </div>

            <p className="mt-4 text-sm font-medium text-purple-200/60">
              Prediction Score
            </p>

          </div>
        </div>

        {/* ANALYSIS STATUS */}

        <div className="rounded-3xl border border-purple-500/20 bg-[#0B172A] p-6">

          <p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200/60">
            Analysis Status
          </p>

          <div className="mt-6">

            <span
              className={`inline-flex rounded-xl border px-4 py-2 text-sm font-bold uppercase tracking-wide ${verdictConfig.badge}`}
            >
              {verdictConfig.label}
            </span>

            <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-purple-200/60">
              Detected Signals
            </p>

            <div className="mt-3 flex flex-wrap gap-2">

              {keywords.map(
                (keyword, index) => (
                  <span
                    key={`${keyword}-${index}`}
                    className="rounded-lg border border-purple-500/20 bg-purple-950/40 px-3 py-2 text-xs font-medium text-purple-200/70"
                  >
                    {keyword}
                  </span>
                )
              )}

            </div>

          </div>
        </div>
      </div>

      {/* ANALYSIS SCORES */}

      <div className="mt-6 rounded-3xl border border-purple-500/20 bg-[#0B172A] p-6">

        <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-purple-200/60">
          Analysis Scores
        </h3>

        {/* MANIPULATION */}

        <div className="mt-7">

          <div className="flex items-center justify-between gap-4">

            <span className="text-sm font-semibold text-purple-200/70">
              Manipulation Indicator
            </span>

            <span
              className={`text-sm font-bold ${verdictConfig.titleColor}`}
            >
              {Math.round(manipulationScore)}/100
            </span>

          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-purple-950/60">

            <div
              className={`h-full rounded-full transition-all duration-1000 ${verdictConfig.progress}`}
              style={{
                width: `${manipulationScore}%`,
              }}
            />

          </div>
        </div>

        {/* AUTHENTICITY */}

        <div className="mt-7">

          <div className="flex items-center justify-between gap-4">

            <span className="text-sm font-semibold text-purple-200/70">
              Authenticity Consistency
            </span>

            <span
              className={`text-sm font-bold ${
                isReal
                  ? "text-emerald-400"
                  : isFake
                    ? "text-red-400"
                    : isSuspicious
                      ? "text-yellow-400"
                      : "text-slate-300"
              }`}
            >
              {Math.round(authenticityScore)}/100
            </span>

          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-purple-950/60">

            <div
              className={`h-full rounded-full transition-all duration-1000 ${
                isReal
                  ? "bg-emerald-500"
                  : isFake
                    ? "bg-red-500"
                    : isSuspicious
                      ? "bg-yellow-500"
                      : "bg-slate-500"
              }`}
              style={{
                width: `${authenticityScore}%`,
              }}
            />

          </div>
        </div>

        {/* FINDINGS */}

        {findings.length > 0 && (
          <div className="mt-8">

            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200/60">
              Detailed Findings
            </h4>

            <div className="mt-4 space-y-3">

              {findings
                .slice(0, 5)
                .map(
                  (finding, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 rounded-xl border border-purple-500/20 bg-[#08111F]/70 p-4"
                    >
                      <AlertTriangle
                        size={17}
                        className={`mt-0.5 shrink-0 ${verdictConfig.iconColor}`}
                      />

                      <p className="text-sm leading-6 text-purple-200/70">
                        {finding}
                      </p>
                    </div>
                  )
                )}

            </div>

          </div>
        )}

        {/* RECOMMENDATION */}

        <div className="mt-8 border-t border-purple-500/20 pt-7">

          <div className="flex items-start gap-3">

            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${verdictConfig.background}`}
            >
              <Lightbulb
                size={21}
                className={verdictConfig.iconColor}
              />
            </div>

            <div>

              <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-purple-50">
                Recommendation
              </h3>

              <p className="mt-1 text-xs text-purple-300/40">
                Based on the detected result and analysis data
              </p>

            </div>

          </div>

          <div
            className={`mt-5 rounded-2xl border p-5 ${verdictConfig.border} ${verdictConfig.background}`}
          >

            <div className="flex items-start gap-3">

              <Sparkles
                size={20}
                className={`mt-0.5 shrink-0 ${verdictConfig.iconColor}`}
              />

              <p className="leading-7 text-purple-200/70">
                {recommendation}
              </p>

            </div>

          </div>

        </div>

      </div>

      {/* FOOTER */}

      <div className="mt-6 flex items-center justify-end gap-2 text-xs text-purple-300/40">

        <BrainCircuit
          size={15}
          className={verdictConfig.iconColor}
        />

        <span>
          AI analysis completed successfully
        </span>

      </div>

    </div>
  );
};

export default ResultPanel;