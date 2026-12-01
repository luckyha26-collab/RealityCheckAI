import API from "./apiClient";

import type {
  NewsAnalysisResult,
  PredictionRecord,
  AnalyticsReport,
} from "../pages/NewsDetection/types";

// Where the analyzed text came from (shown later in History)
export interface NewsSource {
  sourceType: "text" | "url" | "pdf";
  sourceUrl?: string;
  sourceName?: string;
}

export const analyzeNews = async (
  text: string,
  source?: NewsSource
): Promise<NewsAnalysisResult> => {
  const response = await API.post<NewsAnalysisResult>(
    "/api/news/analyze",
    {
      text,
      source_type: source?.sourceType ?? "text",
      source_url: source?.sourceUrl ?? null,
      source_name: source?.sourceName ?? null,
    }
  );

  return response.data;
};

export const extractNewsFromUrl = async (
  url: string
): Promise<string> => {
  const response = await API.post<{ success: boolean; text: string }>(
    "/api/news/extract-url",
    { url }
  );

  return response.data.text;
};

export const extractNewsFromPdf = async (
  file: File
): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);

  // No manual Content-Type: the browser adds the multipart boundary
  const response = await API.post<{ success: boolean; text: string }>(
    "/api/news/extract-pdf",
    formData
  );

  return response.data.text;
};

export const getNewsHistory = async (): Promise<PredictionRecord[]> => {
  const response = await API.get<{
    success: boolean;
    history: PredictionRecord[];
  }>("/api/news/history");

  return response.data.history;
};

export const deleteNewsHistoryItem = async (
  id: string
): Promise<void> => {
  await API.delete(`/api/news/history/${id}`);
};

export const getNewsReport = async (): Promise<AnalyticsReport> => {
  const response = await API.get<{
    success: boolean;
    report: AnalyticsReport;
  }>("/api/news/report");

  return response.data.report;
};