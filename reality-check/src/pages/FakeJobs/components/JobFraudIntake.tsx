import { FileText, Loader2, Search } from "lucide-react";

interface JobFraudIntakeProps {
  text: string;
  onTextChange: (value: string) => void;
  onAnalyze: () => void;
  loading: boolean;
}

const JobFraudIntake = ({
  text,
  onTextChange,
  onAnalyze,
  loading,
}: JobFraudIntakeProps) => {
  const charCount = text.length;
  const tooShort = charCount > 0 && charCount < 30;

  return (
    <div className="rounded-3xl border border-purple-500/20 bg-[#08111F]/80 p-6 shadow-xl shadow-purple-950/20 backdrop-blur-xl sm:p-8">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10">
          <FileText size={28} className="text-purple-400" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-purple-50">
            Job Posting
          </h2>
          <p className="text-sm text-purple-200/60">
            Paste the full job posting to analyze.
          </p>
        </div>
      </div>

      <div className="mt-6">
        <textarea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="Paste the complete job posting here — title, description, requirements, contact details, everything..."
          rows={14}
          className="w-full resize-y rounded-2xl border border-purple-500/20 bg-[#0B172A] p-4 text-sm leading-6 text-purple-100 placeholder:text-purple-300/30 focus:border-purple-500/50 focus:outline-none focus:ring-1 focus:ring-purple-500/50"
        />

        <div className="mt-2 flex items-center justify-between text-xs text-purple-300/40">
          <span>
            {tooShort
              ? "Paste the complete posting (minimum 30 characters)"
              : "Include contact info and any payment/fee requests if present"}
          </span>
          <span>{charCount.toLocaleString()} chars</span>
        </div>
      </div>

      <button
        onClick={onAnalyze}
        disabled={loading || charCount < 30}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-purple-500 px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-purple-400 disabled:cursor-not-allowed disabled:bg-purple-500/20 disabled:text-purple-300/40"
      >
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Analyzing...
          </>
        ) : (
          <>
            <Search size={18} />
            Analyze Posting
          </>
        )}
      </button>
    </div>
  );
};

export default JobFraudIntake;
