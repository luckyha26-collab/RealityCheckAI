import {
  Newspaper,
  Link2,
  Mail,
  ScanFace,
  ShieldCheck,
} from "lucide-react";

import StatCard from "./StatCard";

const stats = [
  {
    title: "News Analyzed",
    value: "12,480",
    subtitle: "Analyzed Today",
    percentage: "+12%",
    increase: true,
    icon: Newspaper,
    color: "bg-[#8B5CF6]",
  },
  {
    title: "URLs Scanned",
    value: "8,320",
    subtitle: "Checked Today",
    percentage: "+8%",
    increase: true,
    icon: Link2,
    color: "bg-violet-600",
  },
  {
    title: "Emails Analyzed",
    value: "5,612",
    subtitle: "Scanned Today",
    percentage: "+15%",
    increase: true,
    icon: Mail,
    color: "bg-emerald-600",
  },
  {
    title: "Deepfakes Detected",
    value: "92",
    subtitle: "Critical Cases",
    percentage: "-3%",
    increase: false,
    icon: ScanFace,
    color: "bg-[#8B5CF6]",
  },
  {
    title: "Overall Accuracy",
    value: "99.8%",
    subtitle: "AI Confidence",
    percentage: "+0.5%",
    increase: true,
    icon: ShieldCheck,
    color: "bg-orange-500",
  },
];

const StatsGrid = () => {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-5">
      {stats.map((stat) => (
        <StatCard
          key={stat.title}
          title={stat.title}
          value={stat.value}
          subtitle={stat.subtitle}
          percentage={stat.percentage}
          increase={stat.increase}
          icon={stat.icon}
          color={stat.color}
        />
      ))}
    </div>
  );
};

export default StatsGrid;























