import API from "./apiClient";

/* ================================
   TYPES
================================ */

export type DashboardStatus = "Fake" | "Real" | "Suspicious" | "Unknown";

export interface DashboardTotals {
  total: number;
  threats: number; // fake / phishing / fraudulent results
  suspicious: number;
  safe: number; // real / safe / legitimate results
  unknown: number;
  today: number;
  last_7_days: number;
  threat_rate: number; // percent of all analyses that were threats
  average_confidence: number | null;
}

export interface DashboardCategory {
  category:
    | "News Detection"
    | "URL Detection"
    | "Email Detection"
    | "Fake Jobs"
    | "Deepfake Detection";
  count: number;
  threats: number;
  today: number;
}

export interface DashboardDay {
  date: string; // 2026-10-07
  label: string; // Wed
  total: number;
  threats: number;
}

export interface DashboardRecent {
  id: string;
  module: string;
  category: string;
  title: string;
  status: DashboardStatus;
  confidence: number | null;
  created_at: string | null;
}

export type ThreatLevelKey = "NONE" | "LOW" | "MEDIUM" | "HIGH";

export interface DashboardThreatLevel {
  level: ThreatLevelKey;
  score: number; // 0-100, used for the bar width and the "(score%)" label
  based_on: number; // number of analyses the level was computed from
}

export interface DashboardSummary {
  success: boolean;
  totals: DashboardTotals;
  by_category: DashboardCategory[];
  daily: DashboardDay[];
  recent: DashboardRecent[];
  threat_level?: DashboardThreatLevel | null;
}

/* ================================
   API CALL
================================ */

export const fetchDashboardSummary = async (): Promise<DashboardSummary> => {
  // Minutes ahead of UTC (India = 330), so "today" and the daily
  // chart follow the user's own days.
  const tzOffsetMinutes = -new Date().getTimezoneOffset();

  const response = await API.get<DashboardSummary>("/api/dashboard/summary", {
    params: { tz_offset_minutes: tzOffsetMinutes },
  });

  return response.data;
};