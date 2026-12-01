import {
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
} from "lucide-react";

import { motion } from "framer-motion";

interface Props {
  collapsed: boolean;
  toggleSidebar: () => void;
}

const SidebarHeader = ({
  collapsed,
  toggleSidebar,
}: Props) => {
  return (
    <div className="border-b border-[#334155] p-5">

      <div className="flex items-center justify-between">

        <div className="flex items-center gap-3">

          <motion.div
            animate={{
              rotate: [0, 8, -8, 0],
            }}
            transition={{
              repeat: Infinity,
              duration: 5,
            }}
            className="rounded-xl bg-[#8B5CF6]/20 p-3"
          >
            <ShieldCheck
              className="text-[#A78BFA]"
              size={24}
            />
          </motion.div>

          {!collapsed && (
            <div>

              <h2 className="text-lg font-bold text-slate-100">
                Reality Check
              </h2>

              <p className="text-xs text-[#94A3B8]">
                AI Cybersecurity
              </p>

            </div>
          )}

        </div>

        <button
          onClick={toggleSidebar}
          className="
          rounded-xl
          p-2
          text-[#94A3B8]
          transition
          hover:bg-[#111C33]
          hover:text-slate-100
          "
        >
          {collapsed ? (
            <PanelLeftOpen size={20} />
          ) : (
            <PanelLeftClose size={20} />
          )}
        </button>

      </div>

    </div>
  );
};

export default SidebarHeader;























