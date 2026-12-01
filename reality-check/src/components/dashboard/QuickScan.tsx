import { motion } from "framer-motion";
import {
  Newspaper,
  Link2,
  Mail,
  ScanFace,
  ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const scanModules = [
  {
    title: "Fake News Detection",
    description: "Analyze news articles using AI",
    icon: Newspaper,
    path: "/news",
    color: "from-[#A78BFA] to-[#A3AD88]",
  },
  {
    title: "URL Detection",
    description: "Check if a website is safe",
    icon: Link2,
    path: "/url",
    color: "from-green-500 to-emerald-500",
  },
  {
    title: "Email Detection",
    description: "Detect phishing emails",
    icon: Mail,
    path: "/email",
    color: "from-orange-500 to-yellow-500",
  },
  {
    title: "Deepfake Detection",
    description: "Detect AI-generated media",
    icon: ScanFace,
    path: "/deepfake",
    color: "from-[#A78BFA] to-[#B8A98A]",
  },
];

const QuickScan = () => {
  const navigate = useNavigate();

  return (
    <section>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-100">
          Quick Scan
        </h2>

        <p className="mt-2 text-[#94A3B8]">
          Choose a module to start AI-powered detection.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {scanModules.map((module) => {
          const Icon = module.icon;

          return (
            <motion.div
              key={module.title}
              whileHover={{
                y: -8,
                scale: 1.02,
              }}
              transition={{ duration: 0.25 }}
              onClick={() => navigate(module.path)}
              className="group cursor-pointer overflow-hidden rounded-3xl border border-[#334155] bg-[#0F172A] p-6 transition hover:border-[#8B5CF6]"
            >
              {/* Icon */}
              <div
                className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-r ${module.color}`}
              >
                <Icon className="h-8 w-8 text-slate-100" />
              </div>

              {/* Title */}
              <h3 className="mt-6 text-xl font-bold text-slate-100">
                {module.title}
              </h3>

              {/* Description */}
              <p className="mt-3 text-sm leading-6 text-[#94A3B8]">
                {module.description}
              </p>

              {/* Button */}
              <div className="mt-8 flex items-center gap-2 text-[#A78BFA] transition group-hover:translate-x-1">
                <span className="font-medium">
                  Start Scan
                </span>

                <ArrowRight size={18} />
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};

export default QuickScan;























