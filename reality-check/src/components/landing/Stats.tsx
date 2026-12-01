import { motion } from "framer-motion";
import {
  Globe,
  ShieldCheck,
  Newspaper,
  Activity,
} from "lucide-react";

const stats = [
  {
    icon: Globe,
    value: "1M+",
    label: "URLs Scanned",
    color: "text-[#A78BFA]",
  },
  {
    icon: Newspaper,
    value: "500K+",
    label: "News Articles",
    color: "text-violet-400",
  },
  {
    icon: ShieldCheck,
    value: "99.8%",
    label: "Detection Accuracy",
    color: "text-green-400",
  },
  {
    icon: Activity,
    value: "24/7",
    label: "Real-Time Monitoring",
    color: "text-[#A78BFA]",
  },
];

const Stats = () => {
  return (
    <section className="bg-[#06152B] py-20">
      <div className="mx-auto max-w-7xl px-6">

        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">

          {stats.map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.15,
                }}
                viewport={{ once: true }}
                whileHover={{
                  y: -8,
                  scale: 1.03,
                }}
                className="rounded-3xl border border-[#334155] bg-[#0F172A]/60 p-8 backdrop-blur-xl transition-all hover:border-violet-400/60 hover:shadow-[0_0_35px_rgba(102,115,79,0.20)]"
              >
                <Icon className={`mb-5 h-10 w-10 ${stat.color}`} />

                <h2 className="text-4xl font-black text-slate-100">
                  {stat.value}
                </h2>

                <p className="mt-3 text-[#94A3B8]">
                  {stat.label}
                </p>
              </motion.div>
            );
          })}

        </div>
      </div>
    </section>
  );
};

export default Stats;























