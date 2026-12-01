import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";

import { fadeUp, hoverCard } from "../../../animations";

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle: string;
  icon: LucideIcon;
  iconColor?: string;
  status?: string;
}

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor = "text-[#A78BFA]",
  status = "Updated just now",
}: StatCardProps) => {
  return (
    <motion.div
      variants={fadeUp}
      {...hoverCard}
      className="relative overflow-hidden rounded-3xl border border-[#334155] bg-[#0F172A]/70 p-6 shadow-xl backdrop-blur-xl transition-all duration-300 hover:border-[#8B5CF6]"
    >
      {/* Background Glow */}
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#A78BFA]/10 blur-3xl" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-sm text-[#94A3B8]">
            {title}
          </p>

          <h2 className="mt-3 text-3xl font-bold text-slate-100">
            {value}
          </h2>

          <p className="mt-2 text-sm text-[#7A806D]">
            {subtitle}
          </p>
        </div>

        <div className="rounded-2xl bg-[#111C33] p-3">
          <Icon className={`h-7 w-7 ${iconColor}`} />
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 text-sm text-green-400">
        <ArrowUpRight size={18} />
        <span>{status}</span>
      </div>
    </motion.div>
  );
};

export default StatCard;























