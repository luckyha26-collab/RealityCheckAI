import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

interface SidebarItemProps {
  title: string;
  icon: LucideIcon;
  path: string;
  collapsed: boolean;
}

const SidebarItem = ({
  title,
  icon: Icon,
  path,
  collapsed,
}: SidebarItemProps) => {
  return (
    <NavLink to={path}>
      {({ isActive }) => (
        <div
          className={`group relative flex items-center gap-4 rounded-2xl px-4 py-3 transition-all duration-300 cursor-pointer
            ${
              isActive
                ? "bg-[#8B5CF6]/20 text-slate-100"
                : "text-[#94A3B8] hover:bg-[#111C33] hover:text-slate-100"
            }`}
        >
          {/* Active Indicator */}
          {isActive && (
            <motion.div
              layoutId="activeIndicator"
              className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-[#A78BFA]"
              transition={{
                type: "spring",
                stiffness: 400,
                damping: 30,
              }}
            />
          )}

          {/* Icon */}
          <div className="relative group">
          <motion.div
            whileHover={{
              scale: 1.1,
              rotate: 5,
            }}
            transition={{
              type: "spring",
              stiffness: 300,
            }}
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition
              ${
                isActive
                  ? "bg-[#A78BFA]/20"
                  : "bg-[#111C33] group-hover:bg-[#1E293B]"
              }`}
          >
            <Icon size={20} />
          </motion.div>
          </div>

          {/* Text */}
          {!collapsed && (
            <span className="font-medium whitespace-nowrap">
              {title}
            </span>
          )}

          {/* Tooltip */}
          {collapsed && (
            <div
              className="
                pointer-events-none
                absolute
                left-20
                opacity-0
                group-hover:opacity-100
                transition-opacity
                duration-200
                rounded-lg
                bg-[#0F172A]
                px-3
                py-2
                text-sm
                text-slate-100
                shadow-xl
                whitespace-nowrap
                z-50
              "
            >
              {title}
            </div>
          )}
        </div>
      )}
    </NavLink>
  );
};

export default SidebarItem;























