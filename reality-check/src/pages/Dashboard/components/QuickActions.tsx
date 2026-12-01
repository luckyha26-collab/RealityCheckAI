import { motion } from "framer-motion";
import {
  Newspaper,
  Link2,
  Mail,
  Briefcase,
  ScanFace,
  ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { fadeUp } from "../../../animations";

const actions = [
  {
    title: "Fake News",
    description: "Verify news articles",
    icon: Newspaper,
    color: "text-[#A78BFA]",
    path: "/news",
  },
  {
    title: "URL Scanner",
    description: "Check website safety",
    icon: Link2,
    color: "text-violet-400",
    path: "/url",
  },
  {
    title: "Email Phishing",
    description: "Analyze suspicious emails",
    icon: Mail,
    color: "text-yellow-400",
    path: "/email",
  },
  {
    title: "Fake Job",
    description: "Detect scam job posts",
    icon: Briefcase,
    color: "text-orange-400",
    path: "/jobs",
  },
  {
    title: "Deepfake",
    description: "Analyze image, audio & video",
    icon: ScanFace,
    color: "text-[#A78BFA]",
    path: "/deepfake",
  },
];

const QuickActions = () => {
  const navigate = useNavigate();

  return (
    <motion.div
      variants={fadeUp}
      className="rounded-3xl border border-[#334155] bg-[#0F172A]/70 p-7 shadow-xl backdrop-blur-xl"
    >
      <h2 className="text-xl font-bold text-slate-100">
        Quick Actions
      </h2>

      <p className="mt-1 text-sm text-[#94A3B8]">
        Start a new AI analysis
      </p>

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {actions.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.title}
              onClick={() => navigate(item.path)}
              className="group rounded-2xl border border-[#334155] bg-[#111C33]/50 p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#8B5CF6]"
            >
              <div className="flex items-center justify-between">
                <Icon className={`h-8 w-8 ${item.color}`} />

                <ArrowRight className="h-5 w-5 text-[#7A806D] transition group-hover:translate-x-1 group-hover:text-[#A78BFA]" />
              </div>

              <h3 className="mt-5 text-lg font-semibold text-slate-100">
                {item.title}
              </h3>

              <p className="mt-2 text-sm text-[#94A3B8]">
                {item.description}
              </p>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
};

export default QuickActions;























