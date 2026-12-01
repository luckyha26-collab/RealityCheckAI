import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Users,
} from "lucide-react";

// Adjust this path to where AuthContext.tsx lives.
// From src/components/admin/AdminSidebar.tsx, "../../AuthContext" means src/AuthContext.tsx
import { useAuth } from "../../pages/Login/AuthContext";

const STORAGE_KEY = "admin-sidebar";

const adminMenu = [
  { title: "User Management", path: "/admin/users", icon: Users },
  { title: "Analysis History", path: "/admin/analyses", icon: ClipboardList },
];

const AdminSidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === "collapsed") {
      setCollapsed(true);
    }
  }, []);

  const toggle = () => {
    const next = !collapsed;

    setCollapsed(next);
    localStorage.setItem(STORAGE_KEY, next ? "collapsed" : "expanded");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initial = (user?.full_name || user?.email || "A")
    .trim()
    .charAt(0)
    .toUpperCase();

  const linkBase =
    "group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition";

  return (
    <aside
      className={`sticky top-0 flex h-screen flex-col border-r border-[#334155] bg-[#06152B] transition-all duration-300 ${
        collapsed ? "w-24" : "w-72"
      }`}
    >
      {/* Header */}

      <div
        className={`flex items-center border-b border-[#334155] p-4 ${
          collapsed ? "justify-center" : "justify-between"
        }`}
      >
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B5CF6] shadow-lg shadow-[#8B5CF6]/30">
              <ShieldCheck size={24} className="text-white" />
            </div>

            <div>
              <h1 className="font-bold leading-tight text-slate-100">
                Reality Check
              </h1>

              <span className="mt-0.5 inline-block rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Admin Panel
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={toggle}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#94A3B8] transition hover:bg-[#111C33] hover:text-slate-100"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
        </button>
      </div>

      {/* Navigation */}

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        {!collapsed && (
          <p className="mb-3 px-3.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#7A806D]">
            Management
          </p>
        )}

        <div className="space-y-2">
          {adminMenu.map(({ title, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              title={collapsed ? title : undefined}
              className={({ isActive }) =>
                `${linkBase} ${collapsed ? "justify-center" : ""} ${
                  isActive
                    ? "bg-[#8B5CF6] text-white shadow-lg shadow-[#8B5CF6]/20"
                    : "text-[#94A3B8] hover:bg-[#111C33] hover:text-slate-100"
                }`
              }
            >
              <Icon size={20} className="shrink-0" />

              {!collapsed && <span>{title}</span>}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Bottom */}

      <div className="space-y-2 border-t border-[#334155] p-3">
        <NavLink
          to="/dashboard"
          title={collapsed ? "Back to app" : undefined}
          className={`${linkBase} text-[#94A3B8] hover:bg-[#111C33] hover:text-slate-100 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <ArrowLeft size={20} className="shrink-0" />

          {!collapsed && <span>Back to app</span>}
        </NavLink>

        {/* Admin card */}

        <div
          className={`flex items-center gap-3 rounded-xl border border-[#334155] bg-[#0F172A]/70 p-3 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8B5CF6]/20 text-sm font-bold text-[#C4B5FD]">
            {initial}
          </div>

          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-100">
                {user?.full_name || "Administrator"}
              </p>

              <p className="truncate text-xs text-[#94A3B8]">{user?.email}</p>
            </div>
          )}

          {!collapsed && (
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition hover:bg-red-500/10 hover:text-red-300"
            >
              <LogOut size={17} />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className={`${linkBase} w-full justify-center text-[#94A3B8] hover:bg-red-500/10 hover:text-red-300`}
          >
            <LogOut size={20} />
          </button>
        )}
      </div>
    </aside>
  );
};

export default AdminSidebar;