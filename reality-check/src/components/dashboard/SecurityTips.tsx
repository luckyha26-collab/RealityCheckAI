import { Lightbulb } from "lucide-react";

const SecurityTips = () => {
  return (
    <div className="rounded-3xl border border-[#334155] bg-[#0F172A] p-6">

      <div className="mb-6 flex items-center gap-3">

        <Lightbulb className="text-yellow-400"/>

        <h2 className="text-2xl font-bold text-slate-100">
          Security Tip
        </h2>

      </div>

      <div className="rounded-2xl bg-yellow-500/10 p-5">

        <p className="text-lg text-slate-100">

          Never enter your password on websites
          that look suspicious or ask for urgent action.

        </p>

      </div>

    </div>
  );
};

export default SecurityTips;























