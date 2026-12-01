export type NewsLabel = "REAL" | "FAKE";

export type SourceReliability = "HIGH" | "MEDIUM" | "LOW";

export interface PreprocessingStep {
  name: string;
  description: string;
  result: string;
}

export interface NewsAnalysisResult {
  id: string;
  label: NewsLabel;
  confidence: number;
  reason: string;
  matchedKeywords: string[];
  emotionalScore: number;
  spamScore: number;
  sourceReliability: SourceReliability;
  languageAnalysis: string;
  preprocessingSteps: PreprocessingStep[];
  createdAt: string;
}

export interface PredictionRecord {
  id: string;
  originalText: string;
  preprocessedText: string;
  label: NewsLabel;
  confidence: number;
  reason: string;
  matchedKeywords: string[];
  emotionalScore: number;
  spamScore: number;
  sourceReliability: SourceReliability;
  languageAnalysis: string;
  createdAt: string;
}

export interface AnalyticsReport {
  totalChecked: number;
  fakeCount: number;
  realCount: number;
  averageConfidence: number;
  averageEmotionalScore: number;
  averageSpamScore: number;
  recentSearches: PredictionRecord[];
  categoryDistribution: { name: string; value: number }[];
}

export type NewsInputType = "text" | "url" | "pdf";

