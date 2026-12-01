import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";

import { useAuth } from "../../pages/Login/AuthContext";
import SidebarHeader from "./SidebarHeader";
import SidebarItem from "./SidebarItem";
import { menuItems, bottomMenu } from "./menu";

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  useEffect(() => {
    const saved = localStorage.getItem("sidebar");

    if (saved === "collapsed") {
      setCollapsed(true);
    }
  }, []);

  const toggleSidebar = () => {
    const next = !collapsed;

    setCollapsed(next);

    localStorage.setItem(
      "sidebar",
      next ? "collapsed" : "expanded"
    );
  };

  return (
    <aside
      className={`
        sticky
        top-0
        h-screen
        bg-[#06152B]
        border-r
        border-[#334155]
        transition-all
        duration-300
        flex
        flex-col
        ${collapsed ? "w-24" : "w-72"}
      `}
    >
      <SidebarHeader
        collapsed={collapsed}
        toggleSidebar={toggleSidebar}
      />

      <div className="flex-1 overflow-y-auto px-3 py-5">

        <div className="space-y-2">

          {menuItems.map((item) => (
            <SidebarItem
              key={item.title}
              title={item.title}
              icon={item.icon}
              path={item.path}
              collapsed={collapsed}
            />
          ))}

        </div>

      </div>

      <div className="border-t border-[#334155] p-3">

        <div className="space-y-2">

          {bottomMenu.map((item) => (
            <SidebarItem
              key={item.title}
              title={item.title}
              icon={item.icon}
              path={item.path}
              collapsed={collapsed}
            />
          ))}

          <button
            type="button"
            onClick={handleLogout}
            className="group relative flex w-full items-center gap-4 rounded-2xl px-4 py-3 text-[#94A3B8] transition-all duration-300 hover:bg-red-500/10 hover:text-red-300 cursor-pointer"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#111C33] transition group-hover:bg-red-500/20">
              <LogOut size={20} />
            </div>

            {!collapsed && (
              <span className="font-medium whitespace-nowrap">
                Logout
              </span>
            )}
          </button>

        </div>

      </div>
    </aside>
  );
};

export default Sidebar;























