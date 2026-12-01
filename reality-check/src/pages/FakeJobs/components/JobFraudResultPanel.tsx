import {
  Briefcase,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  LoaderCircle,
  Lightbulb,
  Sparkles,
  Shield,
  Quote,
} from "lucide-react";

interface RedFlag {
  reason?: string;
  quote?: string;
}

interface JobFraudResult {
  verdict: string;
  confidence: number;
  findings?: string[];
  recommendation?: string;
  reasoning?: string;
  red_flags?: RedFlag[];
}

interface JobFraudResultPanelProps {
  loading: boolean;
  result: JobFraudResult | null;
}

const JobFraudResultPanel = ({
  loading,
  result,
}: JobFraudResultPanelProps) => {
  // -----------------------------------------
  // EMPTY STATE
  // -----------------------------------------

  if (!loading && !result) {
    return (
      <div className="rounded-3xl border border-purple-500/20 bg-[#08111F]/80 p-8 shadow-xl shadow-purple-950/20 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10">
            <Briefcase size={28} className="text-purple-400" />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-purple-50">
              Fraud Assessment
            </h2>
            <p className="text-sm text-purple-200/60">
              Paste a posting to begin analysis.
            </p>
          </div>
        </div>

        <div className="flex h-[560px] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-purple-500/20 bg-purple-500/5">
              <Briefcase
                size={48}
                className="text-purple-400/60"
              />
            </div>

            <h3 className="mt-6 text-xl font-semibold text-purple-50">
              Waiting for Analysis
            </h3>

            <p className="mt-3 leading-6 text-purple-200/60">
              Paste a job posting on the left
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
              Fraud Assessment
            </h2>
            <p className="text-sm text-purple-200/60">
              Analyzing the posting...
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
              <span>Posting Received</span>
            </div>

            <div className="flex items-center gap-3 text-purple-200/60">
              <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-purple-400" />
              <span>Scanning for Red Flags...</span>
            </div>

            <div className="flex items-center gap-3 text-purple-300/40">
              <div className="h-2.5 w-2.5 rounded-full bg-purple-950" />
              <span>Running Fraud Assessment Model...</span>
            </div>

            <div className="flex items-center gap-3 text-purple-300/40">
              <div className="h-2.5 w-2.5 rounded-full bg-purple-950" />
              <span>Generating Report...</span>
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
    result?.verdict?.toLowerCase().trim() || "unknown";

  const verdict =
    rawVerdict === "fake" ||
    rawVerdict === "fraudulent"
      ? "fraudulent"
      : rawVerdict === "real" ||
          rawVerdict === "legitimate"
        ? "legitimate"
        : rawVerdict === "suspicious"
          ? "suspicious"
          : "unknown";

  // -----------------------------------------
  // CONFIDENCE
  // -----------------------------------------

  const confidence = Math.min(
    Math.max(Number(result?.confidence) || 0, 0),
    100
  );

  const isFraudulent = verdict === "fraudulent";
  const isLegitimate = verdict === "legitimate";
  const isSuspicious = verdict === "suspicious";

  // -----------------------------------------
  // VERDICT CONFIGURATION
  // -----------------------------------------

  const verdictConfig = isFraudulent
    ? {
        title: "Fraudulent Posting",
        label: "FRAUD DETECTED",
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
          "The analysis detected indicators commonly associated with fraudulent or scam job postings.",
      }
    : isSuspicious
      ? {
          title: "Suspicious Posting",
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
            "Some characteristics require additional verification before this posting can be considered legitimate.",
        }
      : isLegitimate
        ? {
            title: "Legitimate Posting",
            label: "LIKELY LEGITIMATE",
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
              "The analysis did not identify strong fraud indicators in this posting.",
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
  // FINDINGS / RED FLAGS
  // -----------------------------------------

  const redFlags = (result?.red_flags ?? []).filter(
    (flag) => flag && (flag.reason || flag.quote)
  );

  const findings =
    result?.findings?.filter(
      (finding) => finding && finding.trim().length > 0
    ) ?? [];

  // -----------------------------------------
  // SCORES
  // -----------------------------------------

  const fraudScore = isFraudulent
    ? confidence
    : isSuspicious
      ? Math.max(confidence - 20, 40)
      : isLegitimate
        ? Math.max(100 - confidence, 5)
        : 0;

  const legitimacyScore = isLegitimate
    ? confidence
    : isFraudulent
      ? Math.max(100 - confidence, 5)
      : isSuspicious
        ? Math.max(100 - confidence, 30)
        : 0;

  // -----------------------------------------
  // RECOMMENDATION
  // -----------------------------------------

  const recommendation =
    result?.recommendation?.trim() ||
    "Independently verify the company and role before sharing personal or financial information.";

  // -----------------------------------------
  // CIRCULAR PROGRESS
  // -----------------------------------------

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (confidence / 100) * circumference;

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
                Fraud Assessment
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
              {verdictConfig.description}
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
              <svg className="-rotate-90" width="160" height="160">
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
              Assessment Score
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
              Red Flags Found
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {redFlags.length > 0 ? (
                redFlags.slice(0, 4).map((flag, index) => (
                  <span
                    key={index}
                    className="rounded-lg border border-purple-500/20 bg-purple-950/40 px-3 py-2 text-xs font-medium text-purple-200/70"
                  >
                    {flag.reason && flag.reason.length > 28
                      ? `${flag.reason.slice(0, 28)}...`
                      : flag.reason || "Flagged content"}
                  </span>
                ))
              ) : (
                <span className="rounded-lg border border-purple-500/20 bg-purple-950/40 px-3 py-2 text-xs font-medium text-purple-200/70">
                  No red flags found
                </span>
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

        {/* FRAUD RISK */}

        <div className="mt-7">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-purple-200/70">
              Fraud Risk Score
            </span>

            <span
              className={`text-sm font-bold ${verdictConfig.titleColor}`}
            >
              {Math.round(fraudScore)}/100
            </span>
          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-purple-950/60">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${verdictConfig.progress}`}
              style={{ width: `${fraudScore}%` }}
            />
          </div>
        </div>

        {/* LEGITIMACY */}

        <div className="mt-7">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-purple-200/70">
              Legitimacy Score
            </span>

            <span
              className={`text-sm font-bold ${
                isLegitimate
                  ? "text-emerald-400"
                  : isFraudulent
                    ? "text-red-400"
                    : isSuspicious
                      ? "text-yellow-400"
                      : "text-slate-300"
              }`}
            >
              {Math.round(legitimacyScore)}/100
            </span>
          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-purple-950/60">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${
                isLegitimate
                  ? "bg-emerald-500"
                  : isFraudulent
                    ? "bg-red-500"
                    : isSuspicious
                      ? "bg-yellow-500"
                      : "bg-slate-500"
              }`}
              style={{ width: `${legitimacyScore}%` }}
            />
          </div>
        </div>

        {/* RED FLAG DETAILS (with quotes) */}

        {redFlags.length > 0 && (
          <div className="mt-8">
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200/60">
              Red Flag Details
            </h4>

            <div className="mt-4 space-y-3">
              {redFlags.slice(0, 6).map((flag, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 rounded-xl border border-purple-500/20 bg-[#08111F]/70 p-4"
                >
                  <AlertTriangle
                    size={17}
                    className={`mt-0.5 shrink-0 ${verdictConfig.iconColor}`}
                  />

                  <div className="min-w-0 flex-1">
                    {flag.reason && (
                      <p className="text-sm leading-6 text-purple-200/70">
                        {flag.reason}
                      </p>
                    )}

                    {flag.quote && (
                      <div className="mt-2 flex items-start gap-2 rounded-lg bg-purple-950/40 p-3">
                        <Quote
                          size={14}
                          className="mt-0.5 shrink-0 text-purple-400/60"
                        />
                        <p className="text-xs italic leading-5 text-purple-300/70">
                          {flag.quote}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FINDINGS FALLBACK (when no structured red flags) */}

        {redFlags.length === 0 && findings.length > 0 && (
          <div className="mt-8">
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200/60">
              Detailed Findings
            </h4>

            <div className="mt-4 space-y-3">
              {findings.slice(0, 5).map((finding, index) => (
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
              ))}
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
        <Briefcase size={15} className={verdictConfig.iconColor} />
        <span>Fraud assessment completed successfully</span>
      </div>
    </div>
  );
};

export default JobFraudResultPanel;
