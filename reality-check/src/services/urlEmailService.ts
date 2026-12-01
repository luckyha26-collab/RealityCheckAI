import API from "./apiClient";

/* ================================
   TYPES
================================ */

export interface Indicator {
  name: string;
  status: string;
  detail: string;
  weight: number;
}

export interface VirusTotalStats {
  malicious: number;
  suspicious: number;
  harmless: number;
  undetected: number;
  timeout: number;
}

export interface UrlAnalysis {
  success: boolean;
  verdict: string;
  risk_score: number;
  source: string;
  url: string;
  reasons: string[];
  indicators: Indicator[];
  vt: VirusTotalStats | null;
  error: string | null;
}

export interface EmailLinkResult {
  url: string;
  verdict: string;
  risk_score: number;
  source: string;
  reasons: string[];
}

export interface EmailAttachment {
  filename: string;
  content_type?: string;
  size?: number;
}

export interface EmailAnalysis {
  success: boolean;
  verdict: string;
  risk_score: number;
  source: string;
  subject: string | null;
  sender: string | null;
  reply_to: string | null;
  authentication: { spf: string; dkim: string; dmarc: string };
  extracted_urls: EmailLinkResult[];
  attachments: EmailAttachment[];
  indicators: Indicator[];
  reasons: string[];
  error: string | null;
}

/* ================================
   API CALLS (the login token is added by apiClient)
================================ */

export const analyzeUrl = async (url: string): Promise<UrlAnalysis> => {
  const response = await API.post<UrlAnalysis>("/api/url/analyze", { url });

  return response.data;
};

export const analyzeEmail = async (file: File): Promise<EmailAnalysis> => {
  const formData = new FormData();

  formData.append("file", file);

  // No manual Content-Type: the browser adds the multipart boundary
  const response = await API.post<EmailAnalysis>(
    "/api/email/analyze",
    formData
  );

  return response.data;
};