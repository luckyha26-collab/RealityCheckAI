import { motion } from "framer-motion";
import {
  Newspaper,
  Link2,
  Mail,
  ScanFace,
  ArrowRight,
} from "lucide-react";

const features = [
  {
    title: "Fake News Detection",
    description:
      "Analyze news articles using AI models to detect misinformation and fake content with high accuracy.",
    icon: Newspaper,
    color: "from-[#A78BFA] to-[#A3AD88]",
    badge: "AI",
  },
  {
    title: "URL Detection",
    description:
      "Scan suspicious URLs and identify phishing websites, malware links, and unsafe domains instantly.",
    icon: Link2,
    color: "from-green-500 to-emerald-500",
    badge: "Security",
  },
  {
    title: "Email Phishing Detection",
    description:
      "Detect phishing emails by analyzing headers, links, and suspicious content before opening them.",
    icon: Mail,
    color: "from-orange-500 to-yellow-500",
    badge: "Email",
  },
  {
    title: "Deepfake Detection",
    description:
      "Detect AI-generated images and videos using advanced deep learning algorithms.",
    icon: ScanFace,
    color: "from-[#A78BFA] to-[#B8A98A]",
    badge: "Vision AI",
  },
];

const Features = () => {
  return (
    <section className="bg-[#06152B] py-24">
      <div className="mx-auto max-w-7xl px-6">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <span className="rounded-full border border-[#8B5CF6]/30 bg-[#A78BFA]/10 px-5 py-2 text-sm text-[#A78BFA]">
            Platform Features
          </span>

          <h2 className="mt-6 text-4xl font-bold text-slate-100 md:text-5xl">
            Everything You Need to Stay Secure
          </h2>

          <p className="mx-auto mt-6 max-w-3xl text-lg text-[#94A3B8]">
            Reality Check combines Artificial Intelligence and Cybersecurity
            to detect digital threats before they impact users.
          </p>
        </motion.div>

        {/* Cards */}
        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-4">

          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 60 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.15,
                }}
                viewport={{ once: true }}
                whileHover={{
                  y: -10,
                }}
                className="group relative overflow-hidden rounded-3xl border border-[#334155] bg-[#0F172A]/60 p-8 backdrop-blur-xl transition-all hover:border-violet-400/60 hover:shadow-[0_0_40px_rgba(102,115,79,0.20)]"
              >
                {/* Gradient Glow */}
                <div
                  className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${feature.color}`}
                />

                {/* Badge */}
                <span className="rounded-full border border-[#334155] px-3 py-1 text-xs text-[#94A3B8]">
                  {feature.badge}
                </span>

                {/* Icon */}
                <div
                  className={`mt-6 inline-flex rounded-2xl bg-gradient-to-r ${feature.color} p-4`}
                >
                  <Icon className="h-8 w-8 text-slate-100" />
                </div>

                {/* Title */}
                <h3 className="mt-8 text-2xl font-bold text-slate-100">
                  {feature.title}
                </h3>

                {/* Description */}
                <p className="mt-4 leading-7 text-[#94A3B8]">
                  {feature.description}
                </p>

                {/* Learn More */}
                <button className="mt-8 flex items-center gap-2 text-[#A78BFA] transition group-hover:translate-x-2">
                  Learn More

                  <ArrowRight size={18} />
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Features;























