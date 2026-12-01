import { motion } from "framer-motion";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { fadeUp, hoverCard } from "../../../animations";
import type {
  DashboardRecent,
  DashboardSummary,
} from "../../../services/dashboardService";

interface RecentActivityProps {
  summary: DashboardSummary | null;
  loading: boolean;
}

// "10:15 AM" for today, "7 Oct" for earlier days
const formatWhen = (iso: string | null): string => {
  if (!iso) return "";

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();

  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  return sameDay
    ? date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      })
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const describe = (item: DashboardRecent): string => {
  const parts = [item.category, item.status];

  if (item.confidence !== null && item.confidence > 0) {
    parts.push(`${Math.round(item.confidence)}%`);
  }

  return parts.join(" - ");
};

const kindOf = (status: DashboardRecent["status"]) =>
  status === "Real" ? "safe" : status === "Fake" ? "danger" : "warning";

const RecentActivity = ({ summary, loading }: RecentActivityProps) => {
  const navigate = useNavigate();

  const activities = summary?.recent ?? [];

  return (
    <motion.div
      variants={fadeUp}
      {...hoverCard}
      className="rounded-3xl border border-[#334155] bg-[#0F172A]/70 p-7 shadow-xl backdrop-blur-xl"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">
            Recent Activity
          </h2>

          <p className="mt-1 text-sm text-[#94A3B8]">
            Your latest security analyses
          </p>
        </div>

        {activities.length > 0 && (
          <button
            type="button"
            onClick={() => navigate("/history")}
            className="text-sm font-medium text-[#A78BFA] transition hover:text-[#C4B5FD]"
          >
            View all
          </button>
        )}
      </div>

      <div className="mt-6 space-y-5">
        {loading && !summary && (
          <p className="text-sm text-[#94A3B8]">Loading your activity...</p>
        )}

        {!loading && activities.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#334155] p-6 text-center">
            <p className="font-medium text-slate-100">
              No analyses yet
            </p>

            <p className="mt-1 text-sm text-[#94A3B8]">
              Run your first scan from Quick Actions and it will appear here.
            </p>
          </div>
        )}

        {activities.map((activity) => {
          const kind = kindOf(activity.status);

          const Icon =
            kind === "safe"
              ? CheckCircle2
              : kind === "warning"
              ? AlertTriangle
              : XCircle;

          const iconColor =
            kind === "safe"
              ? "text-green-400"
              : kind === "warning"
              ? "text-yellow-400"
              : "text-red-400";

          return (
            <div
              key={activity.id}
              className="flex items-start gap-4 rounded-2xl border border-[#334155] bg-[#111C33]/50 p-4"
            >
              <Icon className={`mt-1 h-6 w-6 shrink-0 ${iconColor}`} />

              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold text-slate-100">
                  {activity.title}
                </h3>

                <p className="text-sm text-[#94A3B8]">
                  {describe(activity)}
                </p>
              </div>

              <span className="shrink-0 text-xs text-[#7A806D]">
                {formatWhen(activity.created_at)}
              </span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

export default RecentActivity;