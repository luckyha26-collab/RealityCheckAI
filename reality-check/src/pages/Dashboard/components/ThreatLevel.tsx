import { motion } from "framer-motion";
import { ShieldAlert } from "lucide-react";

import { fadeUp, hoverCard } from "../../../animations";
import type { DashboardSummary } from "../../../services/dashboardService";

interface ThreatLevelProps {
  summary: DashboardSummary | null;
  loading: boolean;
}

const styles = {
  NONE: {
    label: "NO DATA",
    text: "text-[#94A3B8]",
    bar: "bg-[#334155]",
    badge: "bg-[#334155]/30",
    message:
      "You haven't run any analyses yet. Start with a quick action below to see your personal threat level.",
  },
  LOW: {
    label: "LOW",
    text: "text-green-400",
    bar: "bg-green-500",
    badge: "bg-green-500/10",
    message:
      "Your recent scans indicate a low security risk. Continue verifying online content before sharing and avoid interacting with suspicious websites.",
  },
  MEDIUM: {
    label: "MEDIUM",
    text: "text-yellow-400",
    bar: "bg-yellow-500",
    badge: "bg-yellow-500/10",
    message:
      "Some of your recent scans found suspicious or fake content. Double-check links, senders and sources before you trust or share anything.",
  },
  HIGH: {
    label: "HIGH",
    text: "text-red-400",
    bar: "bg-red-500",
    badge: "bg-red-500/10",
    message:
      "Many of your recent scans found threats. Be very careful with links, emails, job offers and media you receive, and verify everything independently.",
  },
} as const;

const ThreatLevel = ({ summary, loading }: ThreatLevelProps) => {
  const level = summary?.threat_level;

  // Fall back to NONE if the backend sends a level we have no style for.
  const style = styles[level?.level ?? "NONE"] ?? styles.NONE;

  // Keep the bar width within 0-100.
  const score = Math.min(100, Math.max(0, level?.score ?? 0));

  return (
    <motion.div
      variants={fadeUp}
      {...hoverCard}
      className="rounded-3xl border border-[#334155] bg-[#0F172A]/70 p-7 shadow-xl backdrop-blur-xl"
    >
      <div className="flex items-center gap-3">
        <div className={`rounded-2xl p-3 ${style.badge}`}>
          <ShieldAlert className={`h-7 w-7 ${style.text}`} />
        </div>

        <div>
          <h2 className="text-xl font-bold text-slate-100">
            Threat Level
          </h2>

          <p className="text-sm text-[#94A3B8]">
            {level && level.based_on > 0
              ? `Based on your last ${level.based_on} ${
                  level.based_on === 1 ? "analysis" : "analyses"
                }`
              : "Based on your recent analyses"}
          </p>
        </div>
      </div>

      <div className="mt-8">
        <div className="mb-2 flex justify-between">
          <span className="text-[#94A3B8]">Risk Score</span>

          <span className={`font-semibold ${style.text}`}>
            {loading && !summary ? "..." : `${style.label} (${score}%)`}
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-[#111C33]">
          <div
            className={`h-full rounded-full transition-all duration-700 ${style.bar}`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      <p className="mt-6 leading-7 text-[#94A3B8]">
        {style.message}
      </p>
    </motion.div>
  );
};

export default ThreatLevel;