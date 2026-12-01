import { Bot } from "lucide-react";

const recommendations = [
  "Avoid entering passwords on this website.",
  "Do not download unknown files.",
  "Visit the official website directly.",
  "Report suspicious links if received by email.",
];

const AIRecommendation = () => {
  return (
    <div className="rounded-3xl border border-[#334155] bg-[#0F172A] p-6">

      <div className="mb-6 flex items-center gap-3">

        <Bot className="text-[#A78BFA]" />

        <h2 className="text-2xl font-bold text-slate-100">
          AI Recommendation
        </h2>

      </div>

      <div className="space-y-4">

        {recommendations.map((tip) => (

          <div
            key={tip}
            className="rounded-xl bg-[#A78BFA]/10 p-4 text-[#94A3B8]"
          >

            ✔ {tip}

          </div>

        ))}

      </div>

    </div>
  );
};

export default AIRecommendation;























