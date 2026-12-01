import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import type { Indicator } from "../../services/urlEmailService";

/* ================================
   VERDICT STYLE
================================ */

export type Tone = "red" | "green" | "amber" | "slate";

export const verdictTone = (verdict: string): Tone => {
  const v = verdict.toUpperCase();

  if (v.includes("PHISHING") || v.includes("MALICIOUS")) return "red";
  if (v === "SAFE") return "green";
  if (v === "SUSPICIOUS") return "amber";

  return "slate";
};

const toneStyles: Record<
  Tone,
  { card: string; text: string; ring: string; badge: string }
> = {
  red: {
    card: "border-red-500/30 bg-red-500/10",
    text: "text-red-300",
    ring: "#EF4444",
    badge: "border-red-500/30 bg-red-500/10 text-red-300",
  },
  green: {
    card: "border-green-500/30 bg-green-500/10",
    text: "text-green-300",
    ring: "#22C55E",
    badge: "border-green-500/30 bg-green-500/10 text-green-300",
  },
  amber: {
    card: "border-amber-500/30 bg-amber-500/10",
    text: "text-amber-300",
    ring: "#F59E0B",
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  slate: {
    card: "border-[#334155] bg-[#111C33]/60",
    text: "text-[#CBD5E1]",
    ring: "#8B5CF6",
    badge: "border-[#334155] bg-[#111C33] text-[#94A3B8]",
  },
};

const verdictIcon = (tone: Tone, size = 30) => {
  const className = toneStyles[tone].text;

  if (tone === "red") return <XCircle size={size} className={className} />;
  if (tone === "green") return <CheckCircle2 size={size} className={className} />;
  if (tone === "amber") return <AlertTriangle size={size} className={className} />;

  return <HelpCircle size={size} className={className} />;
};

/* ================================
   SMALL PIECES
================================ */

export const Pill = ({
  tone,
  children,
}: {
  tone: Tone;
  children: ReactNode;
}) => (
  <span
    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${toneStyles[tone].badge}`}
  >
    {children}
  </span>
);

export const statusTone = (status: string): Tone => {
  const s = status.toUpperCase();

  if (s.includes("RISK") || s === "FAIL" || s === "SOFTFAIL") return "red";
  if (s === "PASS") return "green";
  if (s === "INFO") return "amber";

  return "slate";
};

export const Panel = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <div className="rounded-2xl border border-[#334155] bg-[#0F172A]/70 p-6">
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#94A3B8]">
      {title}
    </p>

    <div className="mt-4">{children}</div>
  </div>
);

const ScoreRing = ({ score, tone }: { score: number; tone: Tone }) => {
  const value = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative mx-auto h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#1E293B"
          strokeWidth="10"
        />

        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={toneStyles[tone].ring}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
          className="transition-all duration-700"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-slate-100">{value}%</span>

        <span className="text-[10px] uppercase tracking-widest text-[#7A806D]">
          Risk score
        </span>
      </div>
    </div>
  );
};

/* ================================
   EMPTY / LOADING STATE
================================ */

export const ResultPlaceholder = ({
  loading,
  loadingText,
  title,
  text,
}: {
  loading: boolean;
  loadingText: string;
  title: string;
  text: string;
}) => (
  <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-[#334155] bg-[#0F172A]/70 p-8 text-center">
    {loading ? (
      <>
        <Loader2 size={40} className="animate-spin text-[#A78BFA]" />

        <p className="mt-5 text-sm text-[#94A3B8]">{loadingText}</p>
      </>
    ) : (
      <>
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8B5CF6]/10">
          <ShieldCheck size={30} className="text-[#A78BFA]" />
        </div>

        <h2 className="mt-5 text-lg font-semibold text-slate-100">{title}</h2>

        <p className="mt-2 max-w-sm text-sm leading-6 text-[#94A3B8]">{text}</p>
      </>
    )}
  </div>
);

/* ================================
   MAIN RESULT
================================ */

export const ThreatResult = ({
  verdict,
  riskScore,
  reasons,
  indicators,
  source,
  children,
}: {
  verdict: string;
  riskScore: number;
  reasons: string[];
  indicators: Indicator[];
  source?: string;
  children?: ReactNode;
}) => {
  const tone = verdictTone(verdict);
  const style = toneStyles[tone];

  return (
    <div className="space-y-5">

      {/* Verdict */}

      <div
        className={`flex items-start gap-4 rounded-2xl border p-5 ${style.card}`}
      >
        <div className="mt-0.5 shrink-0">{verdictIcon(tone)}</div>

        <div className="min-w-0">
          <h2 className={`text-2xl font-bold ${style.text}`}>{verdict}</h2>

          <p className="mt-1 text-sm leading-6 text-[#CBD5E1]/80">
            {reasons[0] ?? "Analysis completed."}
          </p>
        </div>
      </div>

      {/* Score and reasons */}

      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Risk score">
          <ScoreRing score={riskScore} tone={tone} />

          {source && (
            <p className="mt-4 text-center text-[11px] text-[#7A806D]">
              Source: {source}
            </p>
          )}
        </Panel>

        <Panel title="Why this verdict">
          <ul className="space-y-2.5">
            {reasons.map((reason, index) => (
              <li
                key={index}
                className="flex gap-2.5 text-xs leading-5 text-[#CBD5E1]"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A78BFA]" />

                {reason}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* Module-specific details */}

      {children}

      {/* Indicators */}

      {indicators.length > 0 && (
        <Panel title="Security indicators">
          <div className="space-y-2">
            {indicators.map((item, index) => (
              <div
                key={index}
                className="flex items-start justify-between gap-4 rounded-xl border border-[#334155]/60 bg-[#111C33]/50 p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-200">
                    {item.name}
                  </p>

                  <p className="mt-0.5 break-words text-[11px] leading-5 text-[#94A3B8]">
                    {item.detail}
                  </p>
                </div>

                <Pill tone={statusTone(item.status)}>{item.status}</Pill>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
};