import { motion } from "framer-motion";
import { Bot, ShieldCheck, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { fadeUp, hoverCard } from "../../../animations";
import type { DashboardSummary } from "../../../services/dashboardService";

interface AIRecommendationProps {
  summary: DashboardSummary | null;
}

// General advice, used to fill up the list
const GENERAL_TIPS = [
  "Verify breaking news before sharing.",
  "Avoid opening links from unknown senders.",
  "Use trusted sources for job applications.",
];

// Tips based on what the user's own scans found
const buildTips = (summary: DashboardSummary | null): string[] => {
  if (!summary || summary.totals.total === 0) {
    return [
      "Run your first scan from Quick Actions to get personalized tips.",
      ...GENERAL_TIPS.slice(0, 2),
    ];
  }

  const threatsIn = (category: string) =>
    summary.by_category.find((item) => item.category === category)?.threats ??
    0;

  const personal: string[] = [];

  const urls = threatsIn("URL Detection");
  if (urls > 0) {
    personal.push(
      `${urls} of your scanned links ${urls === 1 ? "was" : "were"} risky. Never enter passwords on links you did not expect.`
    );
  }

  const emails = threatsIn("Email Detection");
  if (emails > 0) {
    personal.push(
      `${emails} phishing ${emails === 1 ? "email was" : "emails were"} found. Check the sender address, not just the display name.`
    );
  }

  const jobs = threatsIn("Fake Jobs");
  if (jobs > 0) {
    personal.push(
      `${jobs} fake job ${jobs === 1 ? "post was" : "posts were"} detected. Real employers never ask you to pay a fee to get hired.`
    );
  }

  const news = threatsIn("News Detection");
  if (news > 0) {
    personal.push(
      `${news} fake news ${news === 1 ? "article was" : "articles were"} found. Check a second trusted source before sharing.`
    );
  }

  const media = threatsIn("Deepfake Detection");
  if (media > 0) {
    personal.push(
      `${media} manipulated media ${media === 1 ? "file was" : "files were"} detected. Verify the original source of videos, images and voice notes.`
    );
  }

  if (summary.totals.suspicious > 0) {
    personal.push(
      `${summary.totals.suspicious} result${summary.totals.suspicious === 1 ? " was" : "s were"} marked suspicious. Treat those as unsafe until you can verify them.`
    );
  }

  if (personal.length === 0) {
    personal.push(
      "Your scans look clean so far. Keep checking anything unexpected before you trust it."
    );
  }

  // Personal tips first, then general ones, three in total
  return [...personal, ...GENERAL_TIPS].slice(0, 3);
};

const AIRecommendation = ({ summary }: AIRecommendationProps) => {
  const navigate = useNavigate();

  const tips = buildTips(summary);

  return (
    <motion.div
      variants={fadeUp}
      {...hoverCard}
      className="rounded-3xl border border-[#334155] bg-[#0F172A]/70 p-7 shadow-xl backdrop-blur-xl"
    >
      <div className="flex items-center gap-3">

        <div className="rounded-2xl bg-[#8B5CF6]/20 p-3">
          <Bot className="h-7 w-7 text-[#A78BFA]" />
        </div>

        <div>

          <h2 className="text-xl font-bold text-slate-100">
            AI Recommendation
          </h2>

          <p className="text-sm text-[#94A3B8]">
            Personalized security insights
          </p>

        </div>

      </div>

      <div className="mt-6 space-y-4">

        {tips.map((tip) => (
          <div
            key={tip}
            className="flex items-start gap-3 rounded-2xl border border-[#334155] bg-[#111C33]/60 p-4"
          >
            <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-green-400" />

            <p className="text-[#94A3B8]">
              {tip}
            </p>
          </div>
        ))}

      </div>

      <button
        onClick={() => navigate("/history")}
        className="
        mt-6
        flex
        items-center
        gap-2
        rounded-xl
        bg-[#8B5CF6]
        px-5
        py-3
        font-medium
        text-slate-100
        transition
        hover:bg-[#7C3AED]
        "
      >
        View Detailed Report

        <ArrowRight size={18} />
      </button>
    </motion.div>
  );
};

export default AIRecommendation;