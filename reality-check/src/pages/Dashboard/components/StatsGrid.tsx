import { Newspaper, Link2, Mail, ScanFace, Briefcase } from "lucide-react";
import { motion } from "framer-motion";

import StatCard from "./StatCard";
import { staggerContainer } from "../../../animations";
import type {
  DashboardCategory,
  DashboardSummary,
} from "../../../services/dashboardService";

interface StatsGridProps {
  summary: DashboardSummary | null;
  loading: boolean;
}

const cards = [
  {
    category: "News Detection",
    title: "News Checked",
    subtitle: "Fake News Detection",
    icon: Newspaper,
    iconColor: "text-[#A78BFA]",
  },
  {
    category: "URL Detection",
    title: "URLs Scanned",
    subtitle: "Safe & Malicious",
    icon: Link2,
    iconColor: "text-violet-400",
  },
  {
    category: "Email Detection",
    title: "Emails Checked",
    subtitle: "Phishing Detection",
    icon: Mail,
    iconColor: "text-amber-400",
  },
  {
    category: "Fake Jobs",
    title: "Jobs Checked",
    subtitle: "Fake Job Detection",
    icon: Briefcase,
    iconColor: "text-red-400",
  },
  {
    category: "Deepfake Detection",
    title: "Deepfakes Checked",
    subtitle: "Media Analysis",
    icon: ScanFace,
    iconColor: "text-[#A78BFA]",
  },
] as const;

// e.g. "+3 today - 1 flagged", "All clear", "No scans yet"
const statusText = (stats: DashboardCategory | undefined): string => {
  if (!stats || stats.count === 0) return "No scans yet";

  const parts: string[] = [];

  if (stats.today > 0) parts.push(`+${stats.today} today`);
  if (stats.threats > 0) parts.push(`${stats.threats} flagged`);

  return parts.length > 0 ? parts.join(" - ") : "All clear";
};

const StatsGrid = ({ summary, loading }: StatsGridProps) => {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-5"
    >
      {cards.map((card) => {
        const stats = summary?.by_category.find(
          (item) => item.category === card.category
        );

        return (
          <StatCard
            key={card.category}
            title={card.title}
            value={loading && !summary ? "..." : stats?.count ?? 0}
            subtitle={card.subtitle}
            status={loading && !summary ? "Loading..." : statusText(stats)}
            icon={card.icon}
            iconColor={card.iconColor}
          />
        );
      })}
    </motion.div>
  );
};

export default StatsGrid;