import { useEffect, useState } from "react";
import {
  History,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  X,
} from "lucide-react";

import {
  getNewsHistory,
  deleteNewsHistoryItem,
  getNewsReport,
} from "../../../services/newsService";
import type { PredictionRecord, AnalyticsReport } from "../types";

interface HistoryPanelProps {
  onClose: () => void;
  refreshKey: number;
}

const HistoryPanel = ({ onClose, refreshKey }: HistoryPanelProps) => {
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<PredictionRecord[]>([]);
  const [report, setReport] = useState<AnalyticsReport | null>(null);

  const load = async () => {
    try {
      setLoading(true);

      const [historyData, reportData] = await Promise.all([
        getNewsHistory(),
        getNewsReport(),
      ]);

      setHistory(historyData);
      setReport(reportData);
    } catch (error) {
      console.error("Failed to load news history:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const handleDelete = async (id: string) => {
    try {
      await deleteNewsHistoryItem(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      console.error("Failed to delete history item:", error);
    }
  };

  return (
    <div className="rounded-3xl border border-[#334155] bg-[#0F172A] p-8 shadow-xl">

      {/* Header */}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#A78BFA]/15 p-2.5">
            <History size={20} className="text-[#A78BFA]" />
          </div>

          <h2 className="text-xl font-bold text-slate-100">
            Verification History
          </h2>
        </div>

        <button
          onClick={onClose}
          className="text-[#64748B] transition hover:text-slate-200"
        >
          <X size={20} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2
            size={24}
            className="animate-spin text-[#A78BFA]"
          />
        </div>
      ) : (
        <>
          {/* Report Stats */}

          {report && (
            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#334155] bg-[#0B1120] p-4 text-center">
                <p className="text-2xl font-bold text-slate-100">
                  {report.totalChecked}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-wide text-[#64748B]">
                  Total Checked
                </p>
              </div>

              <div className="rounded-xl border border-emerald-900 bg-emerald-950/30 p-4 text-center">
                <p className="text-2xl font-bold text-emerald-400">
                  {report.realCount}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-wide text-[#64748B]">
                  Real
                </p>
              </div>

              <div className="rounded-xl border border-rose-900 bg-rose-950/30 p-4 text-center">
                <p className="text-2xl font-bold text-rose-400">
                  {report.fakeCount}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-wide text-[#64748B]">
                  Fake
                </p>
              </div>
            </div>
          )}

          {/* History List */}

          <div className="mt-6 max-h-[420px] space-y-3 overflow-y-auto pr-1">
            {history.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#64748B]">
                No checks yet — analyze an article to see it here.
              </p>
            ) : (
              history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-[#334155] bg-[#0B1120] p-4"
                >
                  <div
                    className={`mt-0.5 shrink-0 rounded-lg p-1.5 ${
                      item.label === "REAL"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-rose-500/10 text-rose-400"
                    }`}
                  >
                    {item.label === "REAL" ? (
                      <ShieldCheck size={16} />
                    ) : (
                      <ShieldAlert size={16} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold ${
                          item.label === "REAL"
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {item.label}
                      </span>

                      <span className="text-xs text-[#64748B]">
                        {item.confidence.toFixed(1)}% confidence
                      </span>
                    </div>

                    <p className="mt-1 line-clamp-2 text-xs text-[#94A3B8]">
                      {item.originalText}
                    </p>

                    <p className="mt-1 text-[10px] text-[#64748B]">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <button
                    onClick={() => handleDelete(item.id)}
                    className="shrink-0 text-[#64748B] transition hover:text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default HistoryPanel;
