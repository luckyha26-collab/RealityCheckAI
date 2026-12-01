import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Mail,
  Paperclip,
  Search,
  Upload,
  X,
} from "lucide-react";

import {
  analyzeEmail,
  type EmailAnalysis,
} from "../../services/urlEmailService";
import { getErrorMessage } from "../../services/adminService";
import {
  Panel,
  Pill,
  ResultPlaceholder,
  ThreatResult,
  statusTone,
  verdictTone,
} from "../../components/threat/ThreatResult";

const PIPELINE_POINTS = [
  "Safe reading of the email headers and text (nothing is displayed or run)",
  "Links are found and checked with the URL scanner",
  "Sender checks: SPF, DKIM and DMARC results from the email headers",
  "Attachments and pressure language (urgent, gift card, password) are checked",
];

const MAX_SIZE_BYTES = 2_000_000;

const formatSize = (bytes?: number) => {
  if (bytes === undefined) return "";

  return bytes < 1024
    ? `${bytes} B`
    : `${(bytes / 1024).toFixed(1)} KB`;
};

const EmailDetection = () => {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<EmailAnalysis | null>(null);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;

    event.target.value = ""; // allows choosing the same file again

    setResult(null);
    setErrorMsg(null);

    if (!selected) return;

    if (!selected.name.toLowerCase().endsWith(".eml")) {
      setFile(null);
      setErrorMsg("Only .eml email files are supported.");
      return;
    }

    if (selected.size > MAX_SIZE_BYTES) {
      setFile(null);
      setErrorMsg("That file is too large. The limit is 2 MB.");
      return;
    }

    setFile(selected);
  };

  const clearFile = () => {
    setFile(null);
    setResult(null);
    setErrorMsg(null);
  };

  const analyze = async () => {
    if (!file) {
      setErrorMsg("Please choose an .eml file first.");
      return;
    }

    setErrorMsg(null);
    setResult(null);
    setLoading(true);

    try {
      setResult(await analyzeEmail(file));
    } catch (err) {
      setErrorMsg(
        getErrorMessage(
          err,
          "Could not analyze the email. Please make sure the backend is running."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">

      {/* Header */}

      <div>
        <h1 className="text-3xl font-bold text-purple-50">Email Detection</h1>

        <p className="mt-2 text-purple-200/60">
          Upload an email file to check it for phishing, fake senders and
          dangerous links or attachments.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">

        {/* Input */}

        <div className="space-y-6">
          <div className="rounded-2xl border border-[#334155] bg-[#0F172A]/70 p-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/10">
                  <Mail size={20} className="text-[#A78BFA]" />
                </div>

                <h2 className="text-lg font-semibold text-slate-100">
                  Email file
                </h2>
              </div>

              <Pill tone="slate">EMAIL SCAN</Pill>
            </div>

            <input
              ref={inputRef}
              type="file"
              accept=".eml,message/rfc822"
              onChange={handleFile}
              className="hidden"
            />

            {file ? (
              <div className="flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-500/5 p-4">
                <CheckCircle2 size={20} className="shrink-0 text-green-400" />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-100">
                    {file.name}
                  </p>

                  <p className="text-xs text-[#94A3B8]">
                    {formatSize(file.size)} - ready to analyze
                  </p>
                </div>

                <button
                  type="button"
                  onClick={clearFile}
                  className="text-[#94A3B8] transition hover:text-slate-100"
                  aria-label="Remove file"
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#334155] bg-[#0B172A] px-6 py-10 text-center transition hover:border-[#8B5CF6]/60"
              >
                <Upload size={26} className="text-[#A78BFA]" />

                <span className="text-sm font-semibold text-slate-100">
                  Choose an .eml file
                </span>

                <span className="text-xs text-[#7A806D]">
                  In Gmail: open the email, then More, then Download message.
                </span>
              </button>
            )}

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-300">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />

                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={analyze}
              disabled={loading || !file}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#8B5CF6] px-5 py-3.5 font-semibold text-white shadow-lg shadow-[#8B5CF6]/20 transition hover:bg-[#A78BFA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Analyzing email...
                </>
              ) : (
                <>
                  <Search size={18} />
                  Analyze Email
                </>
              )}
            </button>
          </div>

          <Panel title="How the email is checked">
            <ul className="space-y-2.5">
              {PIPELINE_POINTS.map((point) => (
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
              {/* Sender details */}

              <Panel title="Email details">
                <dl className="space-y-3 text-sm">
                  {[
                    ["From", result.sender],
                    ["Reply-To", result.reply_to],
                    ["Subject", result.subject],
                  ].map(([label, value]) => (
                    <div key={label as string}>
                      <dt className="text-xs text-[#7A806D]">{label}</dt>

                      <dd className="mt-0.5 break-words text-[#CBD5E1]">
                        {value || "-"}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-5 flex flex-wrap gap-2">
                  {Object.entries(result.authentication).map(([key, value]) => (
                    <Pill key={key} tone={statusTone(value)}>
                      {key.toUpperCase()}: {value}
                    </Pill>
                  ))}
                </div>
              </Panel>

              {/* Links */}

              {result.extracted_urls.length > 0 && (
                <Panel title={`Links found (${result.extracted_urls.length})`}>
                  <div className="space-y-2">
                    {result.extracted_urls.map((link, index) => (
                      <div
                        key={index}
                        className="rounded-xl border border-[#334155]/60 bg-[#111C33]/50 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 break-all font-mono text-[11px] text-[#CBD5E1]">
                            {link.url}
                          </p>

                          <Pill tone={verdictTone(link.verdict)}>
                            {link.verdict}
                          </Pill>
                        </div>

                        {link.reasons[0] && (
                          <p className="mt-2 text-[11px] leading-5 text-[#94A3B8]">
                            {link.reasons[0]}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </Panel>
              )}

              {/* Attachments */}

              {result.attachments.length > 0 && (
                <Panel title="Attachments">
                  <div className="space-y-2">
                    {result.attachments.map((attachment, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 rounded-xl border border-[#334155]/60 bg-[#111C33]/50 p-3.5"
                      >
                        <Paperclip size={16} className="shrink-0 text-[#A78BFA]" />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-200">
                            {attachment.filename}
                          </p>

                          <p className="text-[11px] text-[#7A806D]">
                            {attachment.content_type}
                            {attachment.size !== undefined &&
                              ` - ${formatSize(attachment.size)}`}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Panel>
              )}
            </ThreatResult>
          ) : (
            <ResultPlaceholder
              loading={loading}
              loadingText="Reading and checking the email..."
              title="Email analysis result"
              text="Upload an .eml file to see the verdict, risk score, sender checks, links and attachments."
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailDetection;