import axios from "axios";

import API from "./apiClient";

/* ================================
   TYPES
================================ */

export interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  is_admin: boolean;
  is_active: boolean;
  created_at: string | null;
  analysis_count: number;
}

export interface AdminAnalysis {
  id: string;
  user_id: string;
  user_email: string | null;
  user_name: string | null;
  module: string;
  source_label: string | null;
  verdict: string;
  confidence: number | null;
  provider: string | null;
  has_media: boolean;
  created_at: string | null;
  raw_result?: Record<string, any>;
}

export interface UserPatch {
  full_name?: string;
  email?: string;
  is_active?: boolean;
  is_admin?: boolean;
}

export interface AnalysisPatch {
  source_label?: string;
  verdict?: string;
}

export interface AnalysisQuery {
  search?: string;
  module?: string;
  verdict?: string;
  limit?: number;
  offset?: number;
}

/* ================================
   ERROR HELPER
================================ */

export const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;

    if (typeof detail === "string") return detail;

    if (Array.isArray(detail)) {
      const text = detail
        .map((item) => item?.msg)
        .filter(Boolean)
        .join("; ");

      if (text) return text;
    }
  }

  return fallback;
};

/* ================================
   USERS
================================ */

export const listUsers = async (params: {
  search?: string;
  limit?: number;
  offset?: number;
}) => {
  const response = await API.get<{
    success: boolean;
    total: number;
    users: AdminUser[];
  }>("/api/admin/users", { params });

  return response.data;
};

export const updateUser = async (
  id: string,
  patch: UserPatch
): Promise<AdminUser> => {
  const response = await API.patch<{ success: boolean; user: AdminUser }>(
    `/api/admin/users/${id}`,
    patch
  );

  return response.data.user;
};

export const deleteUser = async (id: string): Promise<void> => {
  await API.delete(`/api/admin/users/${id}`);
};

/* ================================
   ANALYSES
================================ */

export const listAnalyses = async (params: AnalysisQuery) => {
  const response = await API.get<{
    success: boolean;
    total: number;
    analyses: AdminAnalysis[];
  }>("/api/admin/analyses", { params });

  return response.data;
};

export const getAnalysis = async (id: string): Promise<AdminAnalysis> => {
  const response = await API.get<{
    success: boolean;
    analysis: AdminAnalysis;
  }>(`/api/admin/analyses/${id}`);

  return response.data.analysis;
};

export const updateAnalysis = async (
  id: string,
  patch: AnalysisPatch
): Promise<AdminAnalysis> => {
  const response = await API.patch<{
    success: boolean;
    analysis: AdminAnalysis;
  }>(`/api/admin/analyses/${id}`, patch);

  return response.data.analysis;
};

export const deleteAnalysis = async (id: string): Promise<void> => {
  await API.delete(`/api/admin/analyses/${id}`);
};