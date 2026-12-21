import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Map,
  FolderTree,
  Database,
  GitMerge,
  ShieldCheck,
  Download,
  Users,
  ScrollText,
  Settings,
  Search,
  Moon,
  Sun,
  LogOut,
  Radio,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/directory", label: "Directory", icon: Building2 },
  { to: "/discovery", label: "Discovery", icon: Map },
  { to: "/jobs", label: "Collection jobs", icon: Radio },
  { to: "/sources", label: "Sources", icon: Database },
  { to: "/duplicates", label: "Duplicates", icon: GitMerge },
  { to: "/verification", label: "Verification", icon: ShieldCheck },
  { to: "/exports", label: "Exports", icon: Download },
  { to: "/categories", label: "Categories", icon: FolderTree },
  { to: "/users", label: "Users", icon: Users },
  { to: "/audit", label: "Audit logs", icon: ScrollText },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-ink-950 dark:text-slate-100">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-ink-900 lg:flex lg:flex-col">
        <div className="flex h-16 items-center gap-2 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
            NB
          </div>
          <div>
            <div className="text-sm font-semibold">NaijaBiz</div>
            <div className="text-xs text-slate-500">Intelligence</div>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                    isActive
                      ? "bg-emerald-50 font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`
                }
              >
                <Icon size={16} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-ink-900/90">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800">
            <Search size={14} />
            <span>Search directory from the Directory page</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={toggle} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <div className="text-right text-xs">
              <div className="font-medium">
                {user?.firstName} {user?.lastName}
              </div>
              <div className="text-slate-500">{user?.role}</div>
            </div>
            <button
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
              className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
