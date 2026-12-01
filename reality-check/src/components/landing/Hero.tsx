import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Newspaper,
  Link2,
  Mail,
  ScanFace,
} from "lucide-react";

const features = [
  {
    icon: Newspaper,
    text: "Fake News Detection",
  },
  {
    icon: Link2,
    text: "URL Scanner",
  },
  {
    icon: Mail,
    text: "Email Phishing",
  },
  {
    icon: ScanFace,
    text: "Deepfake Detection",
  },
];

const Hero = () => {
  const navigate = useNavigate();
  return (
    <section className="relative overflow-hidden bg-[#06152B] py-24">
      {/* Background Glow */}
      <div className="absolute left-20 top-20 h-72 w-72 rounded-full bg-[#8B5CF6]/20 blur-[120px]" />
      <div className="absolute right-10 bottom-10 h-80 w-80 rounded-full bg-violet-500/10 blur-[150px]" />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-16 px-6 lg:grid-cols-2">
        {/* LEFT SIDE */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/30 bg-[#A78BFA]/10 px-4 py-2">
            <ShieldCheck className="h-5 w-5 text-[#A78BFA]" />

            <span className="text-sm text-[#A78BFA]">
              AI Powered Cybersecurity Platform
            </span>
          </div>

          <h1 className="text-5xl font-black leading-tight text-slate-100 lg:text-7xl">
            Detect Digital
            <span className="block text-[#8B5CF6]">Threats Instantly</span>
          </h1>

          <p className="mt-8 max-w-xl text-lg leading-8 text-[#94A3B8]">
            Reality Check is an AI-powered cybersecurity platform that detects
            fake news, phishing emails, malicious URLs, and deepfake content
            with enterprise-grade accuracy.
          </p>

          {/* Feature Badges */}
          <div className="mt-8 grid grid-cols-2 gap-4">
            {features.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.text}
                  className="flex items-center gap-3 rounded-xl border border-[#334155] bg-[#0F172A]/60 p-3"
                >
                  <Icon className="h-5 w-5 text-[#A78BFA]" />
                  <span className="text-sm text-[#94A3B8]">{item.text}</span>
                </div>
              );
            })}
          </div>

          {/* Buttons */}
          <div className="mt-10 flex flex-wrap gap-4">
            <button
  onClick={() => navigate("/dashboard")}
  className="flex items-center gap-2 rounded-xl bg-[#8B5CF6] px-7 py-4 font-semibold text-slate-100 transition hover:bg-[#7C3AED]"
>
  Get Started
  <ArrowRight size={20} />
</button>

            <button className="rounded-xl border border-[#334155] px-7 py-4 text-slate-100 transition hover:border-[#8B5CF6]">
              Watch Demo
            </button>
          </div>
        </motion.div>

        {/* RIGHT SIDE */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9 }}
        >
          <div className="rounded-3xl border border-[#334155] bg-[#0F172A]/60 p-8 shadow-2xl backdrop-blur-xl">
            {/* Header */}
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm text-[#94A3B8]">Live Dashboard</p>
                <h3 className="text-2xl font-bold text-slate-100">
                  Threat Overview
                </h3>
              </div>

              <div className="rounded-full bg-green-500/20 px-4 py-2 text-sm font-medium text-green-400">
                ● Secure
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-5">
              <div className="rounded-2xl bg-[#111C33]/60 p-5">
                <p className="text-[#94A3B8]">Threat Score</p>
                <h2 className="mt-2 text-3xl font-bold text-[#A78BFA]">
                  98.7%
                </h2>
              </div>

              <div className="rounded-2xl bg-[#111C33]/60 p-5">
                <p className="text-[#94A3B8]">Accuracy</p>
                <h2 className="mt-2 text-3xl font-bold text-green-400">
                  99.8%
                </h2>
              </div>

              <div className="rounded-2xl bg-[#111C33]/60 p-5">
                <p className="text-[#94A3B8]">News Checked</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-100">
                  12,480
                </h2>
              </div>

              <div className="rounded-2xl bg-[#111C33]/60 p-5">
                <p className="text-[#94A3B8]">URLs Scanned</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-100">
                  8,320
                </h2>
              </div>
            </div>

            {/* Fake Graph */}
            <div className="mt-8">
              <p className="mb-4 text-[#94A3B8]">Threat Activity</p>

              <div className="flex h-36 items-end justify-between gap-2 rounded-xl bg-[#111C33]/50 p-4">
                {[45, 80, 55, 95, 60, 110, 75, 125].map((height, index) => (
                  <motion.div
                    key={index}
                    initial={{ height: 0 }}
                    animate={{ height }}
                    transition={{
                      duration: 0.8,
                      delay: index * 0.1,
                    }}
                    className="w-6 rounded-t-full bg-gradient-to-t from-[#8B5CF6] to-[#A3AD88]"
                  />
                ))}
              </div>
            </div>

            {/* Recent Alerts */}
            <div className="mt-8 rounded-2xl bg-[#111C33]/50 p-5">
              <p className="mb-4 text-lg font-semibold text-slate-100">
                Recent Alerts
              </p>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[#94A3B8]">
                    Phishing Email Blocked
                  </span>
                  <span className="text-green-400">Safe</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#94A3B8]">
                    Fake News Detected
                  </span>
                  <span className="text-red-400">Critical</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#94A3B8]">
                    URL Scan Completed
                  </span>
                  <span className="text-[#A78BFA]">Done</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;























