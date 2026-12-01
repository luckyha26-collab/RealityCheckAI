import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

// Adjust this path to where AuthContext.tsx really lives.
// From src/pages/Register/index.tsx, "../../AuthContext" means src/AuthContext.tsx
import { useAuth } from "../../pages/Login/AuthContext";
import GoogleButton from "../../components/auth/GoogleButton";


const getPasswordRequirements = (password: string) => ({
  minLength: password.length >= 8,
  uppercase: /[A-Z]/.test(password),
  lowercase: /[a-z]/.test(password),
  number: /\d/.test(password),
  special: /[^A-Za-z0-9\s]/.test(password),
  noSpaces: !/\s/.test(password),
});


const isStrongPassword = (password: string) => {
  const requirements = getPasswordRequirements(password);

  return Object.values(requirements).every(Boolean);
};


const Register = () => {

  const navigate = useNavigate();

  // Real backend registration (POST /api/auth/register, then auto-login)
  const { register } = useAuth();


  // -----------------------------------------
  // PASSWORD VISIBILITY
  // -----------------------------------------

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);


  // -----------------------------------------
  // FORM DATA
  // -----------------------------------------

  const [fullName, setFullName] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [acceptTerms, setAcceptTerms] =
    useState(false);

  const [loading, setLoading] =
    useState(false);


  // -----------------------------------------
  // PASSWORD STRENGTH
  // -----------------------------------------

  const passwordRequirements =
    getPasswordRequirements(password);

  const passedRequirements =
    Object.values(passwordRequirements)
      .filter(Boolean).length;


  let passwordStrength = "Weak";

  if (passedRequirements <= 2) {

    passwordStrength = "Weak";

  } else if (passedRequirements <= 4) {

    passwordStrength = "Medium";

  } else if (passedRequirements === 5) {

    passwordStrength = "Strong";

  } else {

    passwordStrength = "Very Strong";

  }


  const requirementItems: { key: keyof typeof passwordRequirements; label: string }[] = [
    { key: "minLength", label: "At least 8 characters" },
    { key: "uppercase", label: "At least one uppercase letter" },
    { key: "lowercase", label: "At least one lowercase letter" },
    { key: "number", label: "At least one number" },
    { key: "special", label: "At least one special character" },
    { key: "noSpaces", label: "No spaces allowed" },
  ];


  // -----------------------------------------
  // SUBMIT
  // -----------------------------------------

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    if (loading) return;


    if (!fullName.trim()) {

      toast.error(
        "Please enter your full name."
      );

      return;

    }


    if (!email.trim()) {

      toast.error(
        "Please enter your email address."
      );

      return;

    }


    if (!password) {

      toast.error(
        "Please enter a password."
      );

      return;

    }


    if (!isStrongPassword(password)) {

      toast.error(
        "Password must contain at least 8 characters, an uppercase letter, a lowercase letter, a number, a special character, and no spaces."
      );

      return;

    }


    if (password !== confirmPassword) {

      toast.error(
        "Passwords do not match."
      );

      return;

    }


    if (!acceptTerms) {

      toast.error(
        "Please accept the Terms and Conditions."
      );

      return;

    }


    // -----------------------------------------
    // REAL REGISTRATION (saves the user in the database)
    // -----------------------------------------

    setLoading(true);

    try {

      // AuthContext.register() creates the account and then logs the user in.
      await register(
        email.trim(),
        password,
        fullName.trim()
      );

      toast.success(
        "Account created successfully!"
      );

      navigate("/dashboard");

    } catch (err: any) {

      toast.error(
        err?.message ||
          "Registration failed. Please try again."
      );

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

            <Link
              to="/"
              className="inline-flex items-center gap-3"
            >

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B5CF6] shadow-lg shadow-[#8B5CF6]/30">

                <ShieldCheck size={28} />

              </div>


              <div>

                <h1 className="text-xl font-bold">
                  Reality Check
                </h1>

                <p className="text-xs text-[#94A3B8]">
                  AI-Powered Truth Detection
                </p>

              </div>

            </Link>


            {/* Main Content */}

            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-xl"
            >

              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-violet-400">
                Get Started
              </p>


              <h2 className="text-5xl font-bold leading-tight">

                Know what is

                <span className="gradient-text">
                  {" "}real.
                </span>

              </h2>


              <p className="mt-6 max-w-lg text-lg leading-8 text-[#94A3B8]">

                Create your Reality Check account and get
                access to intelligent tools designed to help
                you identify suspicious digital content.

              </p>


              {/* Benefits */}

              <div className="mt-10 space-y-4">

                {[
                  "Analyze suspicious content",
                  "Review your detection results",
                  "Access multiple detection modules",
                  "Keep your results organized",
                ].map((item) => (

                  <div
                    key={item}
                    className="flex items-center gap-3 text-[#94A3B8]"
                  >

                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8B5CF6]/20 text-[#A78BFA]">

                      <Check size={14} />

                    </div>


                    <span>
                      {item}
                    </span>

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


            {/* Mobile Logo */}

            <div className="mb-8 flex justify-center lg:hidden">

              <Link
                to="/"
                className="flex items-center gap-3"
              >

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B5CF6]">

                  <ShieldCheck size={25} />

                </div>


                <div>

                  <h1 className="font-bold">
                    Reality Check
                  </h1>

                  <p className="text-xs text-[#7A806D]">
                    AI-Powered Truth Detection
                  </p>

                </div>

              </Link>

            </div>


            {/* Heading */}

            <div className="mb-7">

              <h2 className="text-3xl font-bold">
                Create your account
              </h2>


              <p className="mt-2 text-[#94A3B8]">
                Join Reality Check and start analyzing
                digital content.
              </p>

            </div>


            {/* =====================================
                FORM
            ===================================== */}

            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >


              {/* FULL NAME */}

              <div>

                <label
                  htmlFor="fullName"
                  className="mb-2 block text-sm font-medium text-[#94A3B8]"
                >
                  Full name
                </label>


                <div className="relative">

                  <User
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7A806D]"
                  />


                  <input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(event) =>
                      setFullName(event.target.value)
                    }
                    placeholder="John Doe"
                    autoComplete="name"
                    maxLength={100}
                    className="
                      w-full rounded-xl border border-[#334155]
                      bg-[#0F172A]/70 py-3.5 pl-12 pr-4
                      text-slate-100 placeholder:text-[#7A806D]
                      outline-none transition
                      focus:border-[#8B5CF6]
                      focus:ring-2 focus:ring-[#8B5CF6]/20
                    "
                  />

                </div>

              </div>


              {/* EMAIL */}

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
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="you@example.com"
                    autoComplete="email"
                    maxLength={254}
                    className="
                      w-full rounded-xl border border-[#334155]
                      bg-[#0F172A]/70 py-3.5 pl-12 pr-4
                      text-slate-100 placeholder:text-[#7A806D]
                      outline-none transition
                      focus:border-[#8B5CF6]
                      focus:ring-2 focus:ring-[#8B5CF6]/20
                    "
                  />

                </div>

              </div>


              {/* PASSWORD */}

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
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    maxLength={128}
                    className="
                      w-full rounded-xl border border-[#334155]
                      bg-[#0F172A]/70 py-3.5 pl-12 pr-12
                      text-slate-100 placeholder:text-[#7A806D]
                      outline-none transition
                      focus:border-[#8B5CF6]
                      focus:ring-2 focus:ring-[#8B5CF6]/20
                    "
                  />


                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#7A806D] transition hover:text-slate-100"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >

                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}

                  </button>

                </div>


                {/* PASSWORD STRENGTH */}

                {password && (

                  <div className="mt-3 rounded-xl border border-[#334155] bg-[#0F172A]/40 p-3">


                    <div className="mb-3 flex items-center justify-between text-xs">

                      <span className="font-medium text-[#94A3B8]">
                        Password strength
                      </span>


                      <span
                        className={
                          passwordStrength === "Very Strong"
                            ? "text-emerald-400"
                            : passwordStrength === "Strong"
                              ? "text-[#A78BFA]"
                              : passwordStrength === "Medium"
                                ? "text-amber-400"
                                : "text-red-400"
                        }
                      >
                        {passwordStrength}
                      </span>

                    </div>


                    {/* Strength Bar */}

                    <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-[#111C33]">

                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          passedRequirements === 6
                            ? "w-full bg-emerald-500"
                            : passedRequirements === 5
                              ? "w-5/6 bg-[#A78BFA]"
                              : passedRequirements >= 3
                                ? "w-1/2 bg-amber-500"
                                : "w-1/4 bg-red-500"
                        }`}
                      />

                    </div>


                    {/* REQUIREMENTS */}

                    <div className="space-y-2 text-xs">

                      {requirementItems.map(({ key, label }) => (

                        <div
                          key={key}
                          className={`flex items-center gap-2 ${
                            passwordRequirements[key]
                              ? "text-emerald-400"
                              : key === "noSpaces"
                                ? "text-red-400"
                                : "text-[#7A806D]"
                          }`}
                        >

                          <Check size={14} />

                          <span>
                            {label}
                          </span>

                        </div>

                      ))}

                    </div>

                  </div>

                )}

              </div>


              {/* CONFIRM PASSWORD */}

              <div>

                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium text-[#94A3B8]"
                >
                  Confirm password
                </label>


                <div className="relative">

                  <Lock
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7A806D]"
                  />


                  <input
                    id="confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    maxLength={128}
                    className="
                      w-full rounded-xl border border-[#334155]
                      bg-[#0F172A]/70 py-3.5 pl-12 pr-12
                      text-slate-100 placeholder:text-[#7A806D]
                      outline-none transition
                      focus:border-[#8B5CF6]
                      focus:ring-2 focus:ring-[#8B5CF6]/20
                    "
                  />


                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(
                        !showConfirmPassword
                      )
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#7A806D] transition hover:text-slate-100"
                    aria-label={
                      showConfirmPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >

                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}

                  </button>

                </div>


                {confirmPassword && (

                  <p
                    className={`mt-2 text-xs ${
                      password === confirmPassword
                        ? "text-emerald-400"
                        : "text-red-400"
                    }`}
                  >

                    {password === confirmPassword
                      ? "Passwords match."
                      : "Passwords do not match."}

                  </p>

                )}

              </div>


              {/* TERMS */}

              <label className="flex cursor-pointer items-start gap-3 pt-1">

                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(event) =>
                    setAcceptTerms(event.target.checked)
                  }
                  className="mt-1 h-4 w-4 rounded border-[#334155] bg-[#0F172A] accent-[#8B5CF6]"
                />


                <span className="text-sm leading-6 text-[#94A3B8]">

                  I agree to the{" "}

                  <button
                    type="button"
                    onClick={() =>
                      toast(
                        "Terms and Conditions will be added later."
                      )
                    }
                    className="font-medium text-[#A78BFA] hover:text-[#A78BFA]"
                  >
                    Terms and Conditions
                  </button>

                  {" "}and{" "}

                  <button
                    type="button"
                    onClick={() =>
                      toast(
                        "Privacy Policy will be added later."
                      )
                    }
                    className="font-medium text-[#A78BFA] hover:text-[#A78BFA]"
                  >
                    Privacy Policy
                  </button>

                  .

                </span>

              </label>


              {/* REGISTER BUTTON */}

              <button
                type="submit"
                disabled={loading}
                className="
                  group flex w-full items-center justify-center gap-2
                  rounded-xl bg-[#8B5CF6] px-5 py-3.5
                  font-semibold text-slate-100
                  shadow-lg shadow-[#8B5CF6]/20
                  transition
                  hover:bg-[#A78BFA]
                  hover:shadow-[#A78BFA]/30
                  active:scale-[0.99]
                  disabled:cursor-not-allowed disabled:opacity-60
                "
              >

                {loading ? (

                  <>
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />

                    Creating account...
                  </>

                ) : (

                  <>
                    Create account

                    <ArrowRight
                      size={18}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>

                )}

              </button>


            </form>


            {/* DIVIDER */}

            <div className="my-6 flex items-center gap-4">

              <div className="h-px flex-1 bg-[#111C33]" />

              <span className="text-xs text-[#7A806D]">
                OR
              </span>

              <div className="h-px flex-1 bg-[#111C33]" />

            </div>


            {/* GOOGLE */}

            <GoogleButton />


            {/* LOGIN LINK */}

            <p className="mt-7 text-center text-sm text-[#94A3B8]">

              Already have an account?{" "}

              <Link
                to="/login"
                className="font-semibold text-[#A78BFA] transition hover:text-[#A78BFA]"
              >
                Sign in
              </Link>

            </p>


          </motion.div>

        </div>

      </div>

    </div>

  );

};


export default Register;