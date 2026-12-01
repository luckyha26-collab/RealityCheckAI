import API from "./apiClient";

export type DetectionType = "image" | "video" | "audio";

export interface DeepfakeResponse {
  prediction: string;
  confidence: number;
  fake_probability: number;
  real_probability: number;
  processing_time_ms: number;
  detection_type: string;
  provider: string;
  findings?: string[];
  model?: string;
  feedback?: string;
  recommendation?: string;

  // Image-specific fields may also exist
  resolution?: string;
  blur_score?: number;
  brightness?: number;
}

export const analyzeDeepfake = async (
  file: File,
  detectionType: DetectionType
): Promise<DeepfakeResponse> => {
  const formData = new FormData();

  formData.append("file", file);
  formData.append("detection_type", detectionType);

  // No manual Content-Type: the browser adds the multipart boundary
  const response = await API.post<DeepfakeResponse>(
    "/api/deepfake/analyze",
    formData
  );

  return response.data;
};