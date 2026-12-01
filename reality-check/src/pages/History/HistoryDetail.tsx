import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  Cpu,
  Zap,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import { historyData } from "./historyData";

const HistoryDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const item = historyData.find(
    (historyItem) => historyItem.id === id
  );

  if (!item) {
    return (
      <div className="min-h-screen p-8 text-slate-100">
        <button
          onClick={() => navigate("/history")}
          className="mb-6 flex items-center gap-2 text-[#94A3B8] transition hover:text-[#A78BFA]"
        >
          <ArrowLeft size={20} />
          Back to History
        </button>

        <div className="rounded-2xl border border-[#334155] bg-[#0F172A] p-8">
          <h1 className="text-2xl font-bold">
            History Record Not Found
          </h1>

          <p className="mt-3 text-[#94A3B8]">
            This analysis record may have been removed.
          </p>
        </div>
      </div>
    );
  }

  const isFake = item.prediction.toLowerCase() === "fake";

  return (
    <div className="min-h-screen p-4 md:p-8">

      {/* Back Button */}

      <button
        onClick={() => navigate("/history")}
        className="mb-8 flex items-center gap-2 text-[#94A3B8] transition hover:text-[#A78BFA]"
      >
        <ArrowLeft size={20} />
        Back to History
      </button>

      {/* Header */}

      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">

        <div>
          <p className="text-sm font-medium text-[#A78BFA]">
            {item.module}
          </p>

          <h1 className="mt-2 break-all text-3xl font-bold text-slate-100 md:text-4xl">
            {item.title}
          </h1>

          <p className="mt-3 max-w-2xl text-[#94A3B8]">
            {item.description}
          </p>
        </div>

        {/* Result Badge */}

        <div
          className={`flex items-center gap-3 rounded-2xl border px-5 py-4 ${
            isFake
              ? "border-red-500/30 bg-red-500/10"
              : "border-green-500/30 bg-green-500/10"
          }`}
        >
          {isFake ? (
            <ShieldAlert
              size={30}
              className="text-red-400"
            />
          ) : (
            <ShieldCheck
              size={30}
              className="text-green-400"
            />
          )}

          <div>
            <p className="text-sm text-[#94A3B8]">
              Detection Result
            </p>

            <p
              className={`text-xl font-bold ${
                isFake
                  ? "text-red-400"
                  : "text-green-400"
              }`}
            >
              {item.prediction}
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid */}

      <div className="mt-8 grid gap-6 xl:grid-cols-3">

        {/* Left Side */}

        <div className="space-y-6 xl:col-span-2">

          {/* Confidence */}

          <div className="rounded-2xl border border-[#334155] bg-[#0F172A]/70 p-6">

            <div className="flex items-center justify-between">

              <div>
                <p className="text-sm text-[#94A3B8]">
                  Detection Confidence
                </p>

                <h2 className="mt-1 text-4xl font-bold text-slate-100">
                  {item.confidence.toFixed(2)}%
                </h2>
              </div>

              {isFake ? (
                <AlertTriangle
                  size={42}
                  className="text-red-400"
                />
              ) : (
                <CheckCircle2
                  size={42}
                  className="text-green-400"
                />
              )}

            </div>

            {/* Progress */}

            <div className="mt-6 h-3 overflow-hidden rounded-full bg-[#111C33]">

              <div
                className={`h-full rounded-full ${
                  isFake
                    ? "bg-red-500"
                    : "bg-green-500"
                }`}
                style={{
                  width: `${item.confidence}%`,
                }}
              />

            </div>

          </div>

          {/* Probabilities */}

          {(item.fake_probability !== undefined ||
            item.real_probability !== undefined) && (

            <div className="grid gap-6 md:grid-cols-2">

              <div className="rounded-2xl border border-red-500/20 bg-[#0F172A]/70 p-6">

                <p className="text-sm text-[#94A3B8]">
                  Fake Probability
                </p>

                <p className="mt-2 text-3xl font-bold text-red-400">
                  {item.fake_probability?.toFixed(2) ?? "0.00"}%
                </p>

              </div>

              <div className="rounded-2xl border border-green-500/20 bg-[#0F172A]/70 p-6">

                <p className="text-sm text-[#94A3B8]">
                  Real Probability
                </p>

                <p className="mt-2 text-3xl font-bold text-green-400">
                  {item.real_probability?.toFixed(2) ?? "0.00"}%
                </p>

              </div>

            </div>
          )}

          {/* Findings */}

          <div className="rounded-2xl border border-[#334155] bg-[#0F172A]/70 p-6">

            <h2 className="text-xl font-bold text-slate-100">
              Analysis Findings
            </h2>

            <div className="mt-5 space-y-3">

              {item.findings?.map(
                (finding, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 rounded-xl border border-[#A78BFA]/10 bg-[#111C33]/50 p-4 transition hover:border-[#A78BFA]/30"
                  >
                    <CheckCircle2
                      size={18}
                      className="mt-0.5 shrink-0 text-[#A78BFA]"
                    />

                    <p className="text-sm leading-6 text-[#CBD5E1]">
                      {finding}
                    </p>
                  </div>
                )
              )}

            </div>

          </div>

        </div>

        {/* Right Side */}

        <div className="space-y-6">

          {/* Analysis Information */}

          <div className="rounded-2xl border border-[#334155] bg-[#0F172A]/70 p-6">

            <h2 className="text-xl font-bold text-slate-100">
              Analysis Information
            </h2>

            <div className="mt-6 space-y-5">

              {/* Date & Time */}

              <div className="flex gap-3">

                <Calendar
                  size={20}
                  className="shrink-0 text-[#A78BFA]"
                />

                <div>
                  <p className="text-xs text-[#94A3B8]">
                    Date & Time
                  </p>

                  <p className="mt-1 text-sm text-[#CBD5E1]">
                    {item.date}
                  </p>
                </div>

              </div>

              {/* Provider */}

              <div className="flex gap-3">

                <Cpu
                  size={20}
                  className="shrink-0 text-[#A78BFA]"
                />

                <div>
                  <p className="text-xs text-[#94A3B8]">
                    Provider
                  </p>

                  <p className="mt-1 text-sm text-[#CBD5E1]">
                    {item.provider ?? "Reality Check AI"}
                  </p>
                </div>

              </div>

              {/* Detection Type */}

              <div className="flex gap-3">

                <Zap
                  size={20}
                  className="shrink-0 text-yellow-400"
                />

                <div>
                  <p className="text-xs text-[#94A3B8]">
                    Detection Type
                  </p>

                  <p className="mt-1 capitalize text-sm text-[#CBD5E1]">
                    {item.type}
                  </p>
                </div>

              </div>

              {/* Processing Time */}

              {item.processing_time_ms !== undefined && (

                <div className="flex gap-3">

                  <Clock
                    size={20}
                    className="shrink-0 text-green-400"
                  />

                  <div>
                    <p className="text-xs text-[#94A3B8]">
                      Processing Time
                    </p>

                    <p className="mt-1 text-sm text-[#CBD5E1]">
                      {(item.processing_time_ms / 1000).toFixed(2)} seconds
                    </p>
                  </div>

                </div>

              )}

            </div>

          </div>

          {/* Record ID */}

          <div className="rounded-2xl border border-[#334155] bg-[#0F172A]/70 p-6">

            <p className="text-xs text-[#94A3B8]">
              Analysis Record ID
            </p>

            <p className="mt-2 break-all font-mono text-sm text-[#CBD5E1]">
              {item.id}
            </p>

          </div>

        </div>

      </div>

    </div>
  );
};

export default HistoryDetail;