import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { motion } from "framer-motion";

// Adjust these paths if your files are somewhere else.
// From src/pages/Login/index.tsx, "../../AuthContext" means src/AuthContext.tsx
import { useAuth } from "../Login/AuthContext";
import GoogleButton from "../../components/auth/GoogleButton";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    setError(null);
    setLoading(true);

    try {
      const loggedInUser = await login(email.trim(), password);

      // Admins go to the admin panel, everyone else to the dashboard
      navigate(loggedInUser?.is_admin ? "/admin/users" : "/dashboard");
    } catch (err: any) {
      setError(err?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#06152B] text-slate-100">

      <div className="flex min-h-screen">

        {/* =====================================
            LEFT SIDE
        ===================================== */}

        <div className="relative hidden w-1/2 overflow-hidden lg:flex">

          <div className="absolute inset-0 bg-gradient-to-br from-[#111827] via-[#020617] to-[#0F172A]" />

          <div className="absolute left-10 top-20 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl" />

          <div className="absolute bottom-10 right-10 h-80 w-80 rounded-full bg-[#A78BFA]/10 blur-3xl" />

          <div className="relative z-10 flex w-full flex-col justify-between p-14">

            {/* Logo */}

            <Link to="/" className="inline-flex items-center gap-3">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B5CF6] shadow-lg shadow-[#8B5CF6]/30">
                <ShieldCheck size={28} />
              </div>

              <div>
                <h1 className="text-xl font-bold">Reality Check</h1>

                <p className="text-xs text-[#94A3B8]">
                  AI-Powered Truth Detection
                </p>
              </div>

            </Link>

            {/* Main content */}

            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-xl"
            >

              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-violet-400">
                Welcome Back
              </p>

              <h2 className="text-5xl font-bold leading-tight">
                Know what is
                <span className="gradient-text"> real.</span>
              </h2>

              <p className="mt-6 max-w-lg text-lg leading-8 text-[#94A3B8]">
                Log in to continue checking news, links, emails, job offers and
                media for fake or harmful content.
              </p>

              <div className="mt-10 space-y-4">

                {[
                  "Analyze suspicious content",
                  "Review your detection history",
                  "Access multiple detection modules",
                ].map((item) => (

                  <div
                    key={item}
                    className="flex items-center gap-3 text-[#94A3B8]"
                  >

                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8B5CF6]/20 text-[#A78BFA]">
                      <Check size={14} />
                    </div>

                    <span>{item}</span>

                  </div>

                ))}

              </div>

            </motion.div>

            <p className="text-sm text-[#7A806D]">
              © {new Date().getFullYear()} Reality Check
            </p>

          </div>

        </div>

        {/* =====================================
            RIGHT SIDE
        ===================================== */}

        <div className="flex w-full items-center justify-center px-6 py-10 lg:w-1/2">

          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md"
          >

            {/* Mobile logo */}

            <div className="mb-8 flex justify-center lg:hidden">

              <Link to="/" className="flex items-center gap-3">

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B5CF6]">
                  <ShieldCheck size={25} />
                </div>

                <div>
                  <h1 className="font-bold">Reality Check</h1>

                  <p className="text-xs text-[#7A806D]">
                    AI-Powered Truth Detection
                  </p>
                </div>

              </Link>

            </div>

            {/* Heading */}

            <div className="mb-7">

              <h2 className="text-3xl font-bold">Log in to your account</h2>

              <p className="mt-2 text-[#94A3B8]">
                Enter your details to continue.
              </p>

            </div>

            {/* Form */}

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Email */}

              <div>

                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-[#94A3B8]"
                >
                  Email address
                </label>

                <div className="relative">

                  <Mail
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7A806D]"
                  />

                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    maxLength={254}
                    className="w-full rounded-xl border border-[#334155] bg-[#0F172A]/70 py-3.5 pl-12 pr-4 text-slate-100 placeholder:text-[#7A806D] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20"
                  />

                </div>

              </div>

              {/* Password */}

              <div>

                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-[#94A3B8]"
                >
                  Password
                </label>

                <div className="relative">

                  <Lock
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7A806D]"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    maxLength={128}
                    className="w-full rounded-xl border border-[#334155] bg-[#0F172A]/70 py-3.5 pl-12 pr-12 text-slate-100 placeholder:text-[#7A806D] outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#7A806D] transition hover:text-slate-100"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>

                </div>

              </div>

              {/* Error */}

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-300">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />

                  {error}
                </div>
              )}

              {/* Log in button */}

              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#8B5CF6] px-5 py-3.5 font-semibold text-slate-100 shadow-lg shadow-[#8B5CF6]/20 transition hover:bg-[#A78BFA] hover:shadow-[#A78BFA]/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >

                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Logging in...
                  </>
                ) : (
                  <>
                    Log in
                    <ArrowRight
                      size={18}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}

              </button>

            </form>

            {/* Divider */}

            <div className="my-6 flex items-center gap-4">

              <div className="h-px flex-1 bg-[#111C33]" />

              <span className="text-xs text-[#7A806D]">OR</span>

              <div className="h-px flex-1 bg-[#111C33]" />

            </div>

            {/* Google */}

            <GoogleButton />

            {/* Register link */}

            <p className="mt-7 text-center text-sm text-[#94A3B8]">

              Don't have an account?{" "}

              <Link
                to="/register"
                className="font-semibold text-[#A78BFA] transition hover:text-[#C4B5FD]"
              >
                Sign up
              </Link>

            </p>

          </motion.div>

        </div>

      </div>

    </div>
  );
};

export default Login;