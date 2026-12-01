import { Newspaper, History } from "lucide-react";
import { motion } from "framer-motion";

interface PageHeaderProps {
  showHistory: boolean;
  onToggleHistory: () => void;
}

const PageHeader = ({ showHistory, onToggleHistory }: PageHeaderProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mb-6 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-4">

        <div className="rounded-2xl bg-[#A78BFA]/15 p-4">
          <Newspaper
            size={30}
            className="text-[#A78BFA]"
          />
        </div>

        <div>

          <h1 className="text-3xl font-bold text-slate-100">
            Real-Time News Detection
          </h1>

          <p className="mt-1 text-[#94A3B8]">
            Paste text, a link, or upload a PDF to check whether an
            article shows signs of being real or fabricated.
          </p>

        </div>

      </div>

      <button
        onClick={onToggleHistory}
        className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
          showHistory
            ? "border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#A78BFA]"
            : "border-[#334155] text-[#94A3B8] hover:border-[#8B5CF6] hover:text-[#A78BFA]"
        }`}
      >
        <History size={17} />
        {showHistory ? "Hide History" : "View History"}
      </button>

    </motion.div>
  );
};

export default PageHeader;
