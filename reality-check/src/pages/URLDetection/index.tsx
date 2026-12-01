import { useState } from "react";
import { AlertTriangle, Link2, Loader2, Search } from "lucide-react";

import {
  analyzeUrl,
  type UrlAnalysis,
} from "../../services/urlEmailService";
import { getErrorMessage } from "../../services/adminService";
import {
  Panel,
  Pill,
  ResultPlaceholder,
  ThreatResult,
} from "../../components/threat/ThreatResult";

const METHOD_POINTS = [
  "Threat intelligence from VirusTotal when available",
  "Local URL checks as a fallback (look-alike domains, odd endings, hidden logins)",
  "\"Unknown\" when there is not enough evidence to call a link safe",
  "Your link is never opened by the server",
];

const URLDetection = () => {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<UrlAnalysis | null>(null);

  const analyze = async () => {
    const value = url.trim();

    if (!value) {
      setErrorMsg("Please enter a website URL.");
      return;
    }

    setErrorMsg(null);
    setResult(null);
    setLoading(true);

    try {
      setResult(await analyzeUrl(value));
    } catch (err) {
      setErrorMsg(
        getErrorMessage(
          err,
          "Could not analyze the URL. Please make sure the backend is running."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const vt = result?.vt;

  return (
    <div className="space-y-8">

      {/* Header */}

      <div>
        <h1 className="text-3xl font-bold text-purple-50">URL Detection</h1>

        <p className="mt-2 text-purple-200/60">
          Check a website link for phishing and malicious behavior before you
          open it.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">

        {/* Input */}

        <div className="space-y-6">
          <div className="rounded-2xl border border-[#334155] bg-[#0F172A]/70 p-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/10">
                  <Link2 size={20} className="text-[#A78BFA]" />
                </div>

                <h2 className="text-lg font-semibold text-slate-100">
                  Website URL
                </h2>
              </div>

              <Pill tone="slate">URL SCAN</Pill>
            </div>

            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !loading) analyze();
              }}
              placeholder="https://example.com"
              maxLength={4096}
              className="w-full rounded-xl border border-[#334155] bg-[#0B172A] px-4 py-3.5 text-sm text-slate-100 placeholder:text-[#7A806D] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20"
            />

            <p className="mt-2 text-xs text-[#7A806D]">
              Paste the full link. You don't need to type https://.
            </p>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-300">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />

                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={analyze}
              disabled={loading || !url.trim()}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#8B5CF6] px-5 py-3.5 font-semibold text-white shadow-lg shadow-[#8B5CF6]/20 transition hover:bg-[#A78BFA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Search size={18} />
                  Analyze URL
                </>
              )}
            </button>
          </div>

          <Panel title="Detection method">
            <ul className="space-y-2.5">
              {METHOD_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex gap-2.5 text-xs leading-5 text-[#94A3B8]"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A78BFA]" />

                  {point}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        {/* Result */}

        <div>
          {result ? (
            <ThreatResult
              verdict={result.verdict}
              riskScore={result.risk_score}
              reasons={result.reasons}
              indicators={result.indicators}
              source={result.source}
            >
              <Panel title="Analyzed link">
                <p className="break-all font-mono text-xs text-[#CBD5E1]">
                  {result.url}
                </p>

                {vt && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ["Malicious", vt.malicious, "text-red-300"],
                      ["Suspicious", vt.suspicious, "text-amber-300"],
                      ["Harmless", vt.harmless, "text-green-300"],
                      ["Undetected", vt.undetected, "text-[#CBD5E1]"],
                    ].map(([label, value, color]) => (
                      <div
                        key={label as string}
                        className="rounded-xl border border-[#334155]/60 bg-[#111C33]/50 p-3 text-center"
                      >
                        <p className={`text-xl font-bold ${color}`}>
                          {value as number}
                        </p>

                        <p className="mt-0.5 text-[10px] uppercase tracking-wider text-[#7A806D]">
                          {label as string}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {result.error && (
                  <p className="mt-4 text-xs text-amber-300">
                    Note: {result.error}
                  </p>
                )}
              </Panel>
            </ThreatResult>
          ) : (
            <ResultPlaceholder
              loading={loading}
              loadingText="Checking the link..."
              title="URL analysis result"
              text="Enter a link and run the analysis to see the verdict, risk score and the evidence behind it."
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default URLDetection;























