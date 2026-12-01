import { useState } from "react";
import { useNavigate } from "react-router-dom";
import JobFraudIntake from "./components/JobFraudIntake";
import JobFraudResultPanel from "./components/JobFraudResultPanel";

// Adjust this path to where AuthContext.tsx really lives.
// From src/pages/FakeJobs/index.tsx, "../../AuthContext" means src/AuthContext.tsx
import { useAuth } from "../Login/AuthContext";
import { API_BASE_URL } from "../../config/api";

const API_URL = `${API_BASE_URL}/api/job-fraud/analyze`;

const REQUEST_TIMEOUT_MS = 90_000;

// FastAPI returns `detail` as a string for HTTPException and as an
// array of objects for validation (422) errors.
const extractDetail = (data: any): string | null => {
  const d = data?.detail ?? data?.error;
  if (!d) return null;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) {
    return d.map((x) => x?.msg ?? JSON.stringify(x)).join("; ");
  }
  return JSON.stringify(d);
};

const JobFraudDetectionPage = () => {
  const { authFetch, logout } = useAuth();
  const navigate = useNavigate();

  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (text.trim().length < 30) return;

    setLoading(true);
    setError(null);
    setResult(null);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      let response: Response;

      try {
        // authFetch adds "Authorization: Bearer <token>" automatically
        response = await authFetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
          signal: controller.signal,
        });
      } catch (networkErr) {
        if (controller.signal.aborted) {
          throw new Error("The analysis timed out. Please try again.");
        }
        throw new Error(
          `Could not reach the backend at ${API_URL}. ` +
            `Check that it is running and that CORS allows this origin.`
        );
      }

      // Not logged in, or the token expired: go back to the login page
      if (response.status === 401) {
        logout();
        navigate("/login");
        return;
      }

      // Read as text first: response.json() throws
      // "Unexpected end of JSON input" on an empty body.
      const raw = await response.text();

      let data: any = null;
      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          /* body was not JSON (e.g. an HTML error page) */
        }
      }

      if (!response.ok) {
        const detail = extractDetail(data);
        if (detail) throw new Error(detail);

        throw new Error(
          `POST ${API_URL} failed with ${response.status} ` +
            `${response.statusText}. The server sent ` +
            `${raw ? "a non-JSON response" : "an empty response"}.`
        );
      }

      if (!data || typeof data !== "object") {
        throw new Error(
          `POST ${API_URL} returned ${response.status} but the body ` +
            `was ${raw ? "not valid JSON" : "empty"}.`
        );
      }

      setResult(data);
    } catch (err) {
      console.error("[JobFraud] analyze failed:", err);
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-2xl font-bold text-purple-50">
          Fake Job Detection
        </h1>
        <p className="mt-1 text-sm text-purple-200/60">
          Analyze job postings for fraud indicators, scam language, and
          suspicious requests.
        </p>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <JobFraudIntake
            text={text}
            onTextChange={setText}
            onAnalyze={handleAnalyze}
            loading={loading}
          />

          <JobFraudResultPanel loading={loading} result={result} />
        </div>
      </div>
    </div>
  );
};

export default JobFraudDetectionPage;