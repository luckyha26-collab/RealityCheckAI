import { Brain, BadgeCheck } from "lucide-react";

const reasons = [
  "Domain was registered only 2 days ago.",
  "SSL Certificate is missing.",
  "Multiple redirects detected.",
  "Website appears on threat intelligence lists.",
  "AI confidence is 97%.",
];

const AIAnalysis = () => {
  return (
    <div className="rounded-3xl border border-[#334155] bg-[#0F172A] p-6">

      <div className="mb-6 flex items-center gap-3">

        <Brain className="text-[#A78BFA]" />

        <h2 className="text-2xl font-bold text-slate-100">
          AI Analysis
        </h2>

      </div>

      <div className="space-y-4">

        {reasons.map((reason) => (

          <div
            key={reason}
            className="flex gap-3 rounded-xl bg-[#111C33] p-4"
          >

            <BadgeCheck className="mt-1 h-5 w-5 text-green-400" />

            <p className="text-[#94A3B8]">

              {reason}

            </p>

          </div>

        ))}

      </div>

    </div>
  );
};

export default AIAnalysis;























