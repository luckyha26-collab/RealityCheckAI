import { Bell, Search, User, Menu, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import { useNavigate } from "react-router-dom";
const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/news": "Fake News Detection",
  "/url": "URL Scanner",
  "/email": "Email Phishing Detection",
  "/jobs": "Fake Job Detection",
  "/deepfake": "Deepfake Detection",
  "/history": "History",
  "/reports": "Reports",
  "/settings": "Settings",
};

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPage =
    pageTitles[location.pathname] ?? "Reality Check";

  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="sticky top-0 z-40 border-b border-[#334155] bg-[#08111F]/90 backdrop-blur-xl"
    >
      <div className="flex h-20 items-center justify-between px-8">

        {/* Left */}

        <div className="flex items-center gap-6">

          {/* Mobile Menu */}

          <button className="rounded-xl border border-[#334155] bg-[#0F172A] p-3 transition hover:border-[#8B5CF6] lg:hidden">
            <Menu size={20} className="text-slate-100" />
          </button>

          <div>

            {/* Breadcrumb */}

            <div className="mb-1 flex items-center gap-2 text-sm text-[#94A3B8]">

              <span>Reality Check</span>

              <ChevronRight size={14} />

              <span>{currentPage}</span>

            </div>

            {/* Title */}

            <h1 className="text-2xl font-bold text-slate-100">
              {currentPage}
            </h1>

          </div>

        </div>

        {/* Right */}

        <div className="flex items-center gap-4">

          {/* Search */}

          <div className="relative hidden lg:block">

            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7A806D]"
            />

            <input
              placeholder="Search..."
              className="
              w-72
              rounded-xl
              border
              border-[#334155]
              bg-[#0F172A]
              py-3
              pl-11
              pr-4
              text-slate-100
              outline-none
              transition
              focus:border-[#8B5CF6]
              "
            />

          </div>

          {/* Notification */}

          <button
            className="
            relative
            rounded-xl
            border
            border-[#334155]
            bg-[#0F172A]
            p-3
            transition
            hover:border-[#8B5CF6]
            "
          >
            <Bell size={20} className="text-slate-100" />

            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
          </button>

          {/* User */}

          <button
            onClick={() => navigate("/profile")}
            className="
            flex
            items-center
            gap-3
            rounded-xl
            border
            border-[#334155]
            bg-[#0F172A]
            px-3
            py-2
            transition
            hover:border-[#8B5CF6]
            "
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8B5CF6]">

              <User className="text-slate-100" size={18} />

            </div>

            <div className="hidden text-left xl:block">

              <p className="font-medium text-slate-100">
                Welcome
              </p>

              <p className="text-xs text-[#94A3B8]">
                Secure Account
              </p>

            </div>

          </button>

        </div>

      </div>
    </motion.header>
  );
};

export default Navbar;























