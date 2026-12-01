import { motion } from "framer-motion";
import { fadeUp, hoverCard } from "../../../animations";
import { CalendarDays, ShieldCheck } from "lucide-react";

// Adjust this path if AuthContext.tsx is somewhere else.
// From src/pages/Dashboard/components, "../../../AuthContext" means src/AuthContext.tsx
import { useAuth } from "../../Login/AuthContext";

const WelcomeCard = () => {
  const { user } = useAuth();

  // First name from the account; falls back to the start of the email
  const firstName =
    user?.full_name?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "there";

  const hour = new Date().getHours();

  let greeting = "Good Evening";

  if (hour < 12) greeting = "Good Morning";
  else if (hour < 18) greeting = "Good Afternoon";

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      {...hoverCard}
      className="relative overflow-hidden rounded-3xl border border-[#334155] bg-[#0F172A]/70 p-8 shadow-xl backdrop-blur-xl"
    >
      {/* Background Glow */}
      <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#8B5CF6]/20 blur-3xl" />

      <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

        {/* Left Side */}
        <div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/30 bg-[#A78BFA]/10 px-4 py-2">

            <ShieldCheck className="h-5 w-5 text-[#A78BFA]" />

            <span className="text-sm font-medium text-[#A78BFA]">
              AI Cybersecurity Platform
            </span>

          </div>

          <h1 className="mt-5 text-4xl font-bold text-slate-100">
            {greeting},
            <span className="text-[#A78BFA]"> {firstName} 👋</span>

          </h1>

          <p className="mt-3 max-w-xl text-[#94A3B8]">
            Welcome back to <span className="font-semibold text-slate-100">Reality Check</span>.
            Stay protected from fake news, phishing attacks, malicious URLs,
            fake job postings, and deepfake content.
          </p>

        </div>

        {/* Right Side */}

        <div className="rounded-2xl border border-[#334155] bg-[#111C33]/60 p-5">

          <div className="flex items-center gap-3">

            <CalendarDays className="h-6 w-6 text-[#A78BFA]" />

            <div>

              <p className="text-sm text-[#94A3B8]">
                Today
              </p>

              <p className="font-medium text-slate-100">
                {today}
              </p>

            </div>

          </div>

        </div>

      </div>

    </motion.div>
  );
};

export default WelcomeCard;