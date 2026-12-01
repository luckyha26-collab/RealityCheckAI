import { useRef } from "react";
import type { ChangeEvent } from "react";
import {
  FileText,
  Link2,
  FileUp,
  Trash2,
  Sparkles,
  AlertTriangle,
  Loader2,
  Search,
  RefreshCw,
} from "lucide-react";

import NewsInputTabs from "./NewsInputTabs";
import type { NewsInputType } from "../types";

const MAX_CHARS = 8000;

const SAMPLES = [
  {
    title: "Satirical UFO Landing",
    text: "BREAKING NEWS: NASA officials confirmed yesterday that an unidentified flying object landed in the outer suburbs of New Delhi, India. Scientists report meeting three extraterrestrial delegates who shared advanced zero-gravity engine designs. Local authorities have cordoned off the 5-mile zone under martial guidelines.",
    type: "Fake",
  },
  {
    title: "Federal Monetary Policy",
    text: "The Federal Reserve on Wednesday raised its benchmark interest rate by 0.25 percentage points to a target range of 5.25% to 5.5%, marking the highest level in 22 years. Fed Chair Jerome Powell indicated that future rate decisions will depend entirely on incoming inflation, labor market stability, and consumer price index metrics.",
    type: "Real",
  },
  {
    title: "Miracle Weight Loss Pill",
    text: "ALERT: Doctors are stunned by a brand-new weight loss capsule discovered in the Amazon rainforest! Clinical tests show you can lose up to 35 pounds in just 4 days without exercise, dieting, or change in habits. Big Pharma is currently trying to ban this product to protect their billion-dollar market share. Order now before it's gone forever!",
    type: "Fake",
  },
];

interface InputPanelProps {
  activeInputType: NewsInputType;
  setActiveInputType: (type: NewsInputType) => void;

  text: string;
  setText: (text: string) => void;

  url: string;
  setUrl: (url: string) => void;

  pdfFileName: string | null;
  onPdfSelected: (file: File) => void;
  onClearPdf: () => void;

  pdfParsing: boolean;
  loading: boolean;

  errorMsg: string | null;

  onAnalyze: () => void;
}

const InputPanel = ({
  activeInputType,
  setActiveInputType,
  text,
  setText,
  url,
  setUrl,
  pdfFileName,
  onPdfSelected,
  onClearPdf,
  pdfParsing,
  loading,
  errorMsg,
  onAnalyze,
}: InputPanelProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const wordCount =
    text.trim().length > 0 ? text.trim().split(/\s+/).length : 0;

  const handleTabChange = (type: NewsInputType) => {
    setActiveInputType(type);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (file) {
      onPdfSelected(file);
    }
  };

  const isAnalyzeDisabled =
    loading ||
    pdfParsing ||
    (activeInputType === "text" && !text.trim()) ||
    (activeInputType === "url" && !url.trim() && !text.trim()) ||
    (activeInputType === "pdf" && !pdfFileName && !text.trim());

  return (
    <div className="rounded-3xl border border-[#334155] bg-[#0F172A] p-8 shadow-xl">

      {/* Header */}

      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-100">
          Verify a News Article
        </h2>

        <span className="text-xs font-medium text-[#64748B]">
          AI-powered credibility analysis
        </span>
      </div>

      {/* Tabs */}

      <div className="mt-6">
        <NewsInputTabs
          selected={activeInputType}
          onChange={handleTabChange}
        />
      </div>

      {/* TEXT MODE */}

      {activeInputType === "text" && (
        <div>
          <div className="rounded-2xl border-2 border-dashed border-[#334155] transition-all duration-300 focus-within:border-[#8B5CF6] focus-within:bg-[#A78BFA]/5">
            <textarea
              value={text}
              maxLength={MAX_CHARS}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the news article text here..."
              className="h-64 w-full resize-none rounded-2xl bg-transparent p-5 text-slate-100 placeholder:text-[#64748B] focus:outline-none"
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-xs text-[#64748B]">
            <span>{wordCount} words</span>
            <span>
              {text.length} / {MAX_CHARS} characters
            </span>
          </div>
        </div>
      )}

      {/* URL MODE */}

      {activeInputType === "url" && (
        <div className="mt-2">
          <label className="mb-2 block text-xs font-semibold text-[#94A3B8]">
            Paste Article Link
          </label>

          <div className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-[#334155] px-4 py-3 transition-all duration-300 focus-within:border-[#8B5CF6] focus-within:bg-[#A78BFA]/5">
            <Link2 size={18} className="shrink-0 text-[#A78BFA]" />

            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/news/article"
              className="w-full bg-transparent text-slate-100 placeholder:text-[#64748B] focus:outline-none"
            />
          </div>

          {text.length > 0 && (
            <div className="mt-4 rounded-xl border border-[#334155] bg-[#0B1120] p-4">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8]">
                <RefreshCw size={12} className="text-[#A78BFA]" />
                Extracted Content Preview
              </p>

              <p className="line-clamp-4 text-xs text-[#64748B]">
                {text}
              </p>
            </div>
          )}

          <p className="mt-3 text-xs text-[#64748B]">
            The article's text will be automatically fetched from this
            link when you click Analyze.
          </p>
        </div>
      )}

      {/* PDF MODE */}

      {activeInputType === "pdf" && (
        <div className="mt-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />

          {!pdfFileName ? (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#334155] py-14 transition-all duration-300 hover:border-[#8B5CF6] hover:bg-[#A78BFA]/5"
            >
              <FileUp size={32} className="text-[#A78BFA]" />

              <div className="text-center">
                <p className="font-semibold text-slate-100">
                  Click to upload a PDF
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  News article or press release, up to a few pages
                </p>
              </div>
            </button>
          ) : (
            <div className="flex items-center justify-between rounded-2xl border border-[#334155] bg-[#0B1120] px-5 py-4">
              <div className="flex items-center gap-3">
                <FileText size={20} className="text-[#A78BFA]" />

                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    {pdfFileName}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {pdfParsing
                      ? "Extracting text..."
                      : "Ready for analysis"}
                  </p>
                </div>
              </div>

              <button
                onClick={onClearPdf}
                className="text-[#64748B] transition hover:text-red-400"
              >
                <Trash2 size={18} />
              </button>
            </div>
          )}

          {text.length > 0 && (
            <div className="mt-4 rounded-xl border border-[#334155] bg-[#0B1120] p-4">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8]">
                <RefreshCw size={12} className="text-[#A78BFA]" />
                Extracted Content Preview
              </p>

              <p className="line-clamp-4 text-xs text-[#64748B]">
                {text}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Info row (text mode only, matches original) */}

      {activeInputType === "text" && (
        <div className="mt-4 flex items-center gap-2 text-[#94A3B8]">
          <FileText size={16} className="text-[#A78BFA]" />
          <span>
            Longer, complete articles produce more reliable results.
          </span>
        </div>
      )}

      {/* Preset Samples */}

      <div className="mt-6 border-t border-[#334155] pt-5">
        <p className="mb-3 flex items-center gap-1.5 text-xs font-bold text-[#94A3B8]">
          <Sparkles size={13} className="text-[#A78BFA]" />
          Quick Evaluation Preset Samples
        </p>

        <div className="flex flex-wrap gap-2">
          {SAMPLES.map((sample, idx) => (
            <button
              key={idx}
              onClick={() => {
                setText(sample.text);
                setActiveInputType("text");
                onClearPdf();
              }}
              className="flex max-w-xs flex-col gap-1 rounded-xl border border-[#334155] bg-[#0B1120] px-3 py-2 text-left transition-all hover:border-[#8B5CF6] hover:bg-[#111C33]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-bold text-slate-200">
                  {sample.title}
                </span>

                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                    sample.type === "Real"
                      ? "border border-emerald-900 bg-emerald-950/60 text-emerald-400"
                      : "border border-rose-900 bg-rose-950/60 text-rose-400"
                  }`}
                >
                  {sample.type}
                </span>
              </div>

              <p className="line-clamp-1 text-[10px] text-[#64748B]">
                {sample.text}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Error message */}

      {errorMsg && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-800/60 bg-rose-950/40 p-3.5 text-xs text-rose-300">
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0 text-rose-400"
          />
          <span className="leading-relaxed">{errorMsg}</span>
        </div>
      )}

      {/* Clear text button (text mode only) */}

      {activeInputType === "text" && text.length > 0 && (
        <button
          onClick={() => setText("")}
          className="mt-4 flex items-center gap-2 text-red-400 transition hover:text-red-300"
        >
          <Trash2 size={18} />
          Clear Text
        </button>
      )}

      {/* Analyze Button */}

      <button
        onClick={onAnalyze}
        disabled={isAnalyzeDisabled}
        className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#8B5CF6] py-4 text-lg font-semibold text-slate-100 transition hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:bg-[#1E293B]"
      >
        {loading ? (
          <>
            <Loader2 size={20} className="animate-spin" />
            Analyzing Content & Verifying Facts...
          </>
        ) : pdfParsing ? (
          <>
            <Loader2 size={20} className="animate-spin" />
            Extracting Article Content...
          </>
        ) : (
          <>
            <Search size={20} />
            Analyze News Authenticity
          </>
        )}
      </button>

    </div>
  );
};

export default InputPanel;
