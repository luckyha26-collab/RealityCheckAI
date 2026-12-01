import {
  Newspaper,
  ShieldAlert,
  ShieldCheck,
  LoaderCircle,
  Lightbulb,
  Sparkles,
  AlertTriangle,
} from "lucide-react";

import type { NewsAnalysisResult } from "../types";

interface ResultPanelProps {
  loading: boolean;
  result: NewsAnalysisResult | null;
}

const ResultPanel = ({ loading, result }: ResultPanelProps) => {
  // -----------------------------------------
  // EMPTY STATE
  // -----------------------------------------

  if (!loading && !result) {
    return (
      <div className="rounded-3xl border border-purple-500/20 bg-[#08111F]/80 p-8 shadow-xl shadow-purple-950/20 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10">
            <Newspaper size={28} className="text-purple-400" />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-purple-50">
              AI Analysis
            </h2>

            <p className="text-sm text-purple-200/60">
              Paste an article to begin analysis.
            </p>
          </div>
        </div>

        <div className="flex h-[620px] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-purple-500/20 bg-purple-500/5">
              <Newspaper size={48} className="text-purple-400/60" />
            </div>

            <h3 className="mt-6 text-xl font-semibold text-purple-50">
              Waiting for Analysis
            </h3>

            <p className="mt-3 leading-6 text-purple-200/60">
              Paste a news article or headline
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
              Processing the article...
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
              <span>Text Preprocessing Complete</span>
            </div>

            <div className="flex items-center gap-3 text-purple-200/60">
              <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-purple-400" />
              <span>Running Language Model Analysis...</span>
            </div>

            <div className="flex items-center gap-3 text-purple-300/40">
              <div className="h-2.5 w-2.5 rounded-full bg-purple-950" />
              <span>Cross-Checking Source Signals...</span>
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
  // RESULT VALUES
  // -----------------------------------------

  const label = result?.label === "FAKE" ? "FAKE" : "REAL";

  const confidence = Math.min(
    Math.max(Number(result?.confidence) || 0, 0),
    100
  );

  const isFake = label === "FAKE";

  // -----------------------------------------
  // VERDICT CONFIGURATION
  // -----------------------------------------

  const verdictConfig = isFake
    ? {
        title: "Likely Fake News",
        label: "FAKE DETECTED",
        icon: ShieldAlert,

        border: "border-red-500/30",
        background: "bg-red-500/5",

        iconColor: "text-red-400",
        titleColor: "text-red-400",

        badge: "border-red-500/30 bg-red-500/10 text-red-300",

        progress: "bg-red-500",
        ring: "stroke-red-400",
      }
    : {
        title: "Likely Real News",
        label: "REAL VERIFIED",
        icon: ShieldCheck,

        border: "border-emerald-500/30",
        background: "bg-emerald-500/5",

        iconColor: "text-emerald-400",
        titleColor: "text-emerald-400",

        badge:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",

        progress: "bg-emerald-500",
        ring: "stroke-emerald-400",
      };

  const VerdictIcon = verdictConfig.icon;

  // -----------------------------------------
  // RELIABILITY BADGE COLOR
  // -----------------------------------------

  const reliabilityColor =
    result?.sourceReliability === "HIGH"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : result?.sourceReliability === "MEDIUM"
        ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-300"
        : "border-red-500/30 bg-red-500/10 text-red-300";

  // -----------------------------------------
  // KEYWORDS
  // -----------------------------------------

  const keywords = (result?.matchedKeywords ?? []).slice(0, 6);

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
              {result?.reason}
            </p>
          </div>
        </div>
      </div>

      {/* CONFIDENCE + RELIABILITY */}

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

        {/* SOURCE RELIABILITY */}

        <div className="rounded-3xl border border-purple-500/20 bg-[#0B172A] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200/60">
            Source Reliability
          </p>

          <div className="mt-6">
            <span
              className={`inline-flex rounded-xl border px-4 py-2 text-sm font-bold uppercase tracking-wide ${reliabilityColor}`}
            >
              {result?.sourceReliability ?? "UNKNOWN"}
            </span>

            <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-purple-200/60">
              Matched Signals
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {keywords.length > 0 ? (
                keywords.map((keyword, index) => (
                  <span
                    key={`${keyword}-${index}`}
                    className="rounded-lg border border-purple-500/20 bg-purple-950/40 px-3 py-2 text-xs font-medium text-purple-200/70"
                  >
                    {keyword}
                  </span>
                ))
              ) : (
                <span className="text-xs text-purple-200/40">
                  No specific signals matched.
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

        {/* Emotional Score */}

        <div className="mt-7">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-purple-200/70">
              Emotional Language Score
            </span>

            <span className="text-sm font-bold text-purple-100">
              {Math.round(result?.emotionalScore ?? 0)}/100
            </span>
          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-purple-950/60">
            <div
              className="h-full rounded-full bg-orange-500 transition-all duration-1000"
              style={{
                width: `${result?.emotionalScore ?? 0}%`,
              }}
            />
          </div>
        </div>

        {/* Spam Score */}

        <div className="mt-7">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-purple-200/70">
              Spam / Clickbait Score
            </span>

            <span className="text-sm font-bold text-purple-100">
              {Math.round(result?.spamScore ?? 0)}/100
            </span>
          </div>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-purple-950/60">
            <div
              className="h-full rounded-full bg-pink-500 transition-all duration-1000"
              style={{
                width: `${result?.spamScore ?? 0}%`,
              }}
            />
          </div>
        </div>

        {/* LANGUAGE ANALYSIS */}

        <div className="mt-8">
          <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-purple-200/60">
            Language Analysis
          </h4>

          <div className="mt-4 flex items-start gap-3 rounded-xl border border-purple-500/20 bg-[#08111F]/70 p-4">
            <AlertTriangle
              size={17}
              className={`mt-0.5 shrink-0 ${verdictConfig.iconColor}`}
            />

            <p className="text-sm leading-6 text-purple-200/70">
              {result?.languageAnalysis}
            </p>
          </div>
        </div>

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
                {isFake
                  ? "Verify this article against a trusted, independent news source before sharing it or treating it as fact."
                  : "This article shows characteristics of credible reporting, though independent verification is always a good habit for important news."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}

      <div className="mt-6 flex items-center justify-end gap-2 text-xs text-purple-300/40">
        <Newspaper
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
