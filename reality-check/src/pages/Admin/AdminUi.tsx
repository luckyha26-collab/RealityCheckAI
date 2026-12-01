import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/* ================================
   MODAL
================================ */

export const Modal = ({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    onClick={onClose}
  >
    <div
      className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-[#334155] bg-[#0F172A] p-6 shadow-2xl ${
        wide ? "max-w-2xl" : "max-w-md"
      }`}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-slate-100">{title}</h2>

        <button
          type="button"
          onClick={onClose}
          className="text-[#94A3B8] transition hover:text-slate-100"
          aria-label="Close"
        >
          <X size={20} />
        </button>
      </div>

      {children}
    </div>
  </div>
);

/* ================================
   BADGE
================================ */

type Tone = "red" | "green" | "amber" | "purple" | "slate";

const toneClasses: Record<Tone, string> = {
  red: "border-red-500/30 bg-red-500/10 text-red-300",
  green: "border-green-500/30 bg-green-500/10 text-green-300",
  amber: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  purple: "border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#C4B5FD]",
  slate: "border-[#334155] bg-[#111C33] text-[#94A3B8]",
};

export const Badge = ({
  tone,
  children,
}: {
  tone: Tone;
  children: ReactNode;
}) => (
  <span
    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${toneClasses[tone]}`}
  >
    {children}
  </span>
);

export const verdictTone = (verdict: string): Tone => {
  const v = verdict.toLowerCase();

  if (v.includes("phishing") || v.includes("malicious")) return "red";

  if (["fake", "fraudulent", "fraud", "scam", "deepfake", "ai"].includes(v)) {
    return "red";
  }

  if (["real", "legitimate", "authentic", "human", "safe"].includes(v)) {
    return "green";
  }

  if (["suspicious", "uncertain"].includes(v)) return "amber";

  return "slate";
};

/* ================================
   PAGINATION
================================ */

export const Pagination = ({
  offset,
  limit,
  total,
  onChange,
}: {
  offset: number;
  limit: number;
  total: number;
  onChange: (nextOffset: number) => void;
}) => {
  if (total <= limit) return null;

  const from = offset + 1;
  const to = Math.min(offset + limit, total);

  return (
    <div className="flex items-center justify-between border-t border-[#334155] px-4 py-3 text-sm text-[#94A3B8]">
      <span>
        {from}-{to} of {total}
      </span>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={offset === 0}
          onClick={() => onChange(Math.max(0, offset - limit))}
          className="flex items-center gap-1 rounded-lg border border-[#334155] px-3 py-1.5 transition hover:border-[#A78BFA] hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={16} />
          Previous
        </button>

        <button
          type="button"
          disabled={offset + limit >= total}
          onClick={() => onChange(offset + limit)}
          className="flex items-center gap-1 rounded-lg border border-[#334155] px-3 py-1.5 transition hover:border-[#A78BFA] hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

/* ================================
   SHARED HELPERS
================================ */

export const formatDateTime = (iso: string | null): string => {
  if (!iso) return "-";

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

export const inputClass =
  "w-full rounded-xl border border-[#334155] bg-[#0B172A] px-4 py-3 text-sm text-slate-100 placeholder:text-[#7A806D] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20";

export const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-lg border border-[#334155] text-[#94A3B8] transition hover:border-[#A78BFA] hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-[#334155] disabled:hover:text-[#94A3B8]";