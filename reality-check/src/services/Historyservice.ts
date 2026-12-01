import API from "./apiClient";

/* ================================
   TYPES (same shape the History page already uses)
================================ */

export type ModuleType =
  | "News Detection"
  | "URL Detection"
  | "Email Detection"
  | "Fake Jobs"
  | "Deepfake Detection";

export type StatusType = "Fake" | "Real" | "Suspicious" | "Unknown";

export interface HistoryItem {
  id: string;
  module: ModuleType;
  title: string;
  input: string;
  status: StatusType;
  confidence: number;
  date: string;
  time: string;
  provider?: string;
  detectionType?: "image" | "video" | "audio";
  findings?: string[];
  fakeProbability?: number;
  realProbability?: number;
  processingTime?: number;
  feedback?: string;
  hasMedia?: boolean;
  originalFilename?: string;
}

/* ================================
   RECORD FROM THE BACKEND (analysis_records row)
================================ */

interface HistoryRecordDto {
  id: string;
  module: string;
  source_label: string | null;
  verdict: string;
  confidence: number | null;
  fake_probability: number | null;
  real_probability: number | null;
  provider: string | null;
  has_media?: boolean;
  raw_result: Record<string, any> | null;
  created_at: string | null;
}

/* ================================
   MAPPING HELPERS
================================ */

const toModuleLabel = (module: string): ModuleType => {
  const m = module.toLowerCase();

  if (m.includes("news")) return "News Detection";
  if (m.includes("url")) return "URL Detection";
  if (m.includes("email")) return "Email Detection";
  if (m.includes("job")) return "Fake Jobs";

  // image / video / audio
  return "Deepfake Detection";
};

const toDetectionType = (
  module: string
): "image" | "video" | "audio" | undefined => {
  const m = module.toLowerCase();

  if (m === "image" || m === "video" || m === "audio") return m;

  return undefined;
};

const toStatus = (value: unknown): StatusType => {
  const v = String(value ?? "").toLowerCase().trim();

  // URL and Email modules use "PHISHING / MALICIOUS"
  if (v.includes("phishing") || v.includes("malicious")) return "Fake";

  if (
    [
      "fake", "fraudulent", "fraud", "scam", "deepfake", "ai",
      "ai-generated", "ai_generated", "synthetic", "manipulated",
      "phishing", "malicious",
    ].includes(v)
  ) {
    return "Fake";
  }

  if (
    [
      "real", "legitimate", "authentic", "human", "genuine",
      "safe", "benign",
    ].includes(v)
  ) {
    return "Real";
  }

  if (
    ["suspicious", "uncertain", "medium", "risky", "unverified"].includes(v)
  ) {
    return "Suspicious";
  }

  return "Unknown";
};

// Accepts 0-1 or 0-100 and always returns a 0-100 percentage.
const toPercent = (value: unknown): number => {
  const n = Number(value);

  if (!Number.isFinite(n)) return 0;

  const percent = n > 0 && n <= 1 ? n * 100 : n;

  return Math.min(Math.max(percent, 0), 100);
};

const optionalPercent = (value: unknown): number | undefined =>
  value === null || value === undefined ? undefined : toPercent(value);

const collectFindings = (raw: Record<string, any>): string[] => {
  const findings: string[] = [];

  const listKeys = [
    "findings", "reasons", "red_flags", "redFlags",
    "indicators", "warnings", "flags",
  ];

  for (const key of listKeys) {
    if (Array.isArray(raw[key])) {
      for (const item of raw[key]) {
        if (typeof item === "string" && item.trim()) {
          findings.push(item.trim());
        }
      }
    }
  }

  const textKeys: [string, string][] = [
    ["reason", "Reason"],
    ["summary", "Summary"],
    ["explanation", "Explanation"],
    ["recommendation", "Recommendation"],
  ];

  for (const [key, label] of textKeys) {
    if (typeof raw[key] === "string" && raw[key].trim()) {
      findings.push(`${label}: ${raw[key].trim()}`);
    }
  }

  if (
    Array.isArray(raw.matchedKeywords) &&
    raw.matchedKeywords.length > 0
  ) {
    findings.push(`Matched keywords: ${raw.matchedKeywords.join(", ")}`);
  }

  return Array.from(new Set(findings));
};

const formatDateTime = (iso: string | null) => {
  if (!iso) return { date: "", time: "" };

  const d = new Date(iso);

  if (Number.isNaN(d.getTime())) return { date: "", time: "" };

  const startOfDay = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();

  const diffDays = Math.round(
    (startOfDay(new Date()) - startOfDay(d)) / 86_400_000
  );

  const date =
    diffDays === 0
      ? "Today"
      : diffDays === 1
        ? "Yesterday"
        : d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          });

  const time = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return { date, time };
};

const DEFAULT_INPUT: Record<ModuleType, string> = {
  "News Detection": "News text analyzed for misinformation indicators.",
  "URL Detection": "URL scanned for phishing and malicious indicators.",
  "Email Detection": "Email analyzed for phishing and social engineering.",
  "Fake Jobs": "Job listing analyzed for scam and fraud indicators.",
  "Deepfake Detection":
    "Media file analyzed for AI-generated or manipulated content.",
};

// What the user actually submitted: pasted text, a URL, or the job posting.
const pickInput = (module: ModuleType, raw: Record<string, any>): string => {
  const asText = (value: unknown): string =>
    typeof value === "string" ? value.trim() : "";

  if (module === "News Detection") {
    const url = asText(raw.sourceUrl);
    const name = asText(raw.sourceName);
    const text = asText(raw.originalText);

    const head = url ? `URL: ${url}` : name ? `PDF: ${name}` : "";

    if (head && text) return `${head}\n\n${text}`;
    if (head) return head;
    if (text) return text;
  }

  if (module === "Fake Jobs") {
    const text = asText(raw.input_text);

    if (text) return text;
  }

  if (module === "URL Detection") {
    const url = asText(raw.url);

    if (url) return url;
  }

  if (module === "Email Detection") {
    const lines: string[] = [];
    const sender = asText(raw.sender);
    const subject = asText(raw.subject);

    if (sender) lines.push(`From: ${sender}`);
    if (subject) lines.push(`Subject: ${subject}`);

    if (lines.length > 0) return lines.join("\n");
  }

  return DEFAULT_INPUT[module];
};

const mapRecord = (dto: HistoryRecordDto): HistoryItem => {
  const raw = dto.raw_result ?? {};
  const module = toModuleLabel(dto.module);

  // Prefer the detector's own fields: some modules store "label"
  // instead of "verdict"/"prediction", which leaves the verdict
  // column as "unknown".
  const verdict = raw.verdict ?? raw.prediction ?? raw.label ?? dto.verdict;

  const { date, time } = formatDateTime(dto.created_at);

  const input = pickInput(module, raw);

  const processing = Number(raw.processing_time_ms);

  return {
    id: dto.id,
    module,
    title: dto.source_label?.trim() || `${module} analysis`,
    input,
    status: toStatus(verdict),
    confidence: toPercent(dto.confidence ?? raw.confidence),
    date,
    time,
    provider: dto.provider ?? raw.provider ?? undefined,
    detectionType: toDetectionType(dto.module),
    findings: collectFindings(raw),
    fakeProbability: optionalPercent(dto.fake_probability),
    realProbability: optionalPercent(dto.real_probability),
    processingTime: Number.isFinite(processing) ? processing : undefined,
    feedback:
      typeof raw.feedback === "string" && raw.feedback.trim()
        ? raw.feedback.trim()
        : undefined,
    hasMedia: Boolean(dto.has_media),
    originalFilename:
      typeof raw.original_filename === "string"
        ? raw.original_filename
        : undefined,
  };
};

/* ================================
   API CALLS
================================ */

export const fetchHistory = async (): Promise<HistoryItem[]> => {
  const response = await API.get<{
    success: boolean;
    total: number;
    history: HistoryRecordDto[];
  }>("/api/history", { params: { limit: 500 } });

  return response.data.history.map(mapRecord);
};

export const fetchHistoryItem = async (id: string): Promise<HistoryItem> => {
  const response = await API.get<{
    success: boolean;
    record: HistoryRecordDto;
  }>(`/api/history/${id}`);

  return mapRecord(response.data.record);
};

export const deleteHistoryItem = async (id: string): Promise<void> => {
  await API.delete(`/api/history/${id}`);
};

// Downloads the stored image/video/audio (with the login token) and
// returns a temporary browser URL for <img>, <video> or <audio>.
// Call URL.revokeObjectURL(url) when you are done with it.
export const fetchHistoryMedia = async (id: string): Promise<string> => {
  const response = await API.get(`/api/history/${id}/file`, {
    responseType: "blob",
  });

  return URL.createObjectURL(response.data as Blob);
};