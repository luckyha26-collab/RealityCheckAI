import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, RefreshCw } from "lucide-react";

import { staggerContainer } from "../../animations";
import {
  fetchDashboardSummary,
  type DashboardSummary,
} from "../../services/dashboardService";
import { getErrorMessage } from "../../services/adminService";

import WelcomeCard from "./components/WelcomeCard";
import StatsGrid from "./components/StatsGrid";
import AIRecommendation from "./components/AIRecommendation";
import ThreatLevel from "./components/ThreatLevel";
import RecentActivity from "./components/RecentActivity";
import QuickActions from "./components/QuickActions";

const Dashboard = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setSummary(await fetchDashboardSummary());
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not load your dashboard. Please make sure the backend is running."
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      <WelcomeCard />

      {error && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
          <span className="flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" />

            {error}
          </span>

          <button
            type="button"
            onClick={load}
            className="flex shrink-0 items-center gap-2 rounded-lg border border-red-500/30 px-3 py-1.5 transition hover:bg-red-500/10"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      <StatsGrid summary={summary} loading={loading} />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <AIRecommendation summary={summary} />

        <ThreatLevel summary={summary} loading={loading} />
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <RecentActivity summary={summary} loading={loading} />

        <QuickActions />
      </div>
    </motion.div>
  );
};

export default Dashboard;