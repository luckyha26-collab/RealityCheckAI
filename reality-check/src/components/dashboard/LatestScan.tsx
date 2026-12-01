import { motion } from "framer-motion";
import {
  ShieldAlert,
  ArrowRight,
  Clock3,
  //BadgeCheck,
} from "lucide-react";

const LatestScan = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border border-[#334155] bg-[#0F172A] p-6"
    >
      {/* Header */}

      <div className="flex items-center justify-between">

        <div>

          <h2 className="text-2xl font-bold text-slate-100">
            Latest Scan
          </h2>

          <p className="text-[#94A3B8]">
            Your most recent security scan
          </p>

        </div>

        <ShieldAlert className="h-10 w-10 text-[#A78BFA]" />

      </div>

      {/* Body */}

      <div className="mt-8 space-y-5">

        <div className="flex justify-between">

          <span className="text-[#94A3B8]">
            Scan Type
          </span>

          <span className="font-medium text-slate-100">
            URL Detection
          </span>

        </div>

        <div className="flex justify-between">

          <span className="text-[#94A3B8]">
            Result
          </span>

          <span className="rounded-full bg-red-500/20 px-3 py-1 text-red-400">
            Dangerous
          </span>

        </div>

        <div className="flex justify-between">

          <span className="text-[#94A3B8]">
            Confidence
          </span>

          <span className="text-slate-100">
            97%
          </span>

        </div>

        <div className="flex justify-between">

          <span className="text-[#94A3B8]">
            Time
          </span>

          <div className="flex items-center gap-2 text-slate-100">

            <Clock3 size={16} />

            2 minutes ago

          </div>

        </div>

      </div>

      <button className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#8B5CF6] py-3 font-medium text-slate-100 transition hover:bg-[#7C3AED]">

        View Full Report

        <ArrowRight size={18} />

      </button>

    </motion.div>
  );
};

export default LatestScan;























