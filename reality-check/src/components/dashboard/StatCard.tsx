import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  percentage: string;
  increase?: boolean;
  icon: LucideIcon;
  color: string;
}

const StatCard = ({
  title,
  value,
  subtitle,
  percentage,
  increase = true,
  icon: Icon,
  color,
}: StatCardProps) => {
  return (
    <motion.div
      whileHover={{
        y: -8,
        scale: 1.02,
      }}
      transition={{ duration: 0.25 }}
      className="group relative overflow-hidden rounded-3xl border border-[#334155] bg-[#0F172A]/70 p-6 backdrop-blur-xl"
    >
      {/* Background Glow */}
      <div
        className={`absolute -right-8 -top-8 h-28 w-28 rounded-full ${color} opacity-10 blur-3xl transition-opacity duration-300 group-hover:opacity-20`}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-[#94A3B8]">{title}</p>

          <h2 className="mt-3 text-4xl font-bold text-slate-100">
            {value}
          </h2>
        </div>

        <div
          className={`flex h-16 w-16 items-center justify-center rounded-2xl ${color}`}
        >
          <Icon className="h-8 w-8 text-slate-100" />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 flex items-center justify-between">
        <span className="text-sm text-[#94A3B8]">
          {subtitle}
        </span>

        <div
          className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium ${
            increase
              ? "bg-green-500/20 text-green-400"
              : "bg-red-500/20 text-red-400"
          }`}
        >
          {increase ? (
            <TrendingUp size={16} />
          ) : (
            <TrendingDown size={16} />
          )}

          {percentage}
        </div>
      </div>
    </motion.div>
  );
};

export default StatCard;























