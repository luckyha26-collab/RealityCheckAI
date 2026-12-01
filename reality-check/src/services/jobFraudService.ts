import API from "./apiClient";

export interface JobFraudResponse {
  [key: string]: unknown; // replace with the real fields once you see the backend response
}

export const analyzeJobFraud = async (
  jobText: string
): Promise<JobFraudResponse> => {
  const response = await API.post<JobFraudResponse>(
    "/api/job-fraud/analyze",
    { text: jobText } // must match what the backend expects
  );

  return response.data;
};