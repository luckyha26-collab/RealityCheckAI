export type DetectionType = "image" | "video" | "audio";

export interface AnalysisResult {
  verdict: "Real" | "Fake" | "Suspicious";
  confidence: number;
  reasons: string[];
  recommendation: string;
}


















