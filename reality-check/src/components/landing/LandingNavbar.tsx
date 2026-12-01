import { Languages, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const LandingNavbar = () => {
  const { t, i18n } = useTranslation();

  const changeLanguage = (language: "en" | "hi" | "mr") => {
    i18n.changeLanguage(language);
    localStorage.setItem("app_language", language);
  };

  const currentLanguage =
    i18n.resolvedLanguage === "hi" || i18n.resolvedLanguage === "mr"
      ? i18n.resolvedLanguage
      : "en";

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-[#334155] bg-[#1C2312]/90 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#06152B]">
            <ShieldCheck className="h-6 w-6 text-[#8B5CF6]" />
          </div>

          <div>
            <h1 className="text-lg font-bold text-slate-100">
              {t("landingNavbar.appName")}
            </h1>

            <p className="text-xs text-slate-100">
              {t("landingNavbar.tagline")}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="hidden items-center gap-8 md:flex">
          <a
            href="#home"
            className="text-sm text-slate-100 transition hover:text-slate-100"
          >
            {t("landingNavbar.home")}
          </a>

          <a
            href="#features"
            className="text-sm text-slate-100 transition hover:text-slate-100"
          >
            {t("landingNavbar.features")}
          </a>

          <a
            href="#dashboard"
            className="text-sm text-slate-100 transition hover:text-slate-100"
          >
            {t("landingNavbar.dashboard")}
          </a>
          <a
            href="#contact"
            className="text-sm text-slate-100 transition hover:text-slate-100"
          >
            {t("landingNavbar.contact")}
          </a>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-4">
          
          {/* Language Selector */}
          <div className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-[#94A3B8]" />

            <select
              value={currentLanguage}
              onChange={(e) =>
                changeLanguage(e.target.value as "en" | "hi" | "mr")
              }
              aria-label={t("common.language")}
              className="cursor-pointer rounded-lg border border-[#334155] bg-[#111C33] px-2 py-2 text-sm text-slate-100 outline-none transition hover:bg-[#EEE9DC]"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="mr">मराठी</option>
            </select>
          </div>

          {/* Login */}
          <Link
            to="/login"
            className="hidden text-sm font-medium text-[#94A3B8] transition hover:text-slate-100 sm:block"
          >
            {t("landingNavbar.login")}
          </Link>

          {/* Get Started */}
          <Link
            to="/register"
            className="rounded-lg bg-[#8B5CF6] px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-[#74805A]"
          >
            {t("landingNavbar.getStarted")}
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default LandingNavbar;



















