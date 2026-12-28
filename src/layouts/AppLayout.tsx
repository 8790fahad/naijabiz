import { FormEvent, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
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
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { cn } from "../components/ui";

const sections = [
  {
    label: "Overview",
    items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Collection",
    items: [
      { to: "/directory", label: "Directory", icon: Building2 },
      { to: "/discovery", label: "Discovery", icon: Map },
      { to: "/jobs", label: "Collection jobs", icon: Radio },
      { to: "/sources", label: "Sources", icon: Database },
    ],
  },
  {
    label: "Data quality",
    items: [
      { to: "/duplicates", label: "Duplicates", icon: GitMerge },
      { to: "/verification", label: "Verification", icon: ShieldCheck },
      { to: "/exports", label: "Exports", icon: Download },
    ],
  },
  {
    label: "Administration",
    items: [
      { to: "/categories", label: "Categories", icon: FolderTree },
      { to: "/users", label: "Users", icon: Users },
      { to: "/audit", label: "Audit logs", icon: ScrollText },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const allItems = sections.flatMap((s) => s.items);

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-sm font-bold text-white shadow-md shadow-emerald-600/25">
        NB
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">NaijaBiz</div>
        <div className="text-[11px] font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Intelligence
        </div>
      </div>
    </div>
  );
}

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="scroll-thin flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {sections.map((section) => (
        <div key={section.label}>
          <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {section.label}
          </div>
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition",
                      isActive
                        ? "bg-emerald-50 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r bg-emerald-500" />
                      )}
                      <Icon size={16} className={isActive ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200"} />
                      {item.label}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const current =
    location.pathname === "/"
      ? allItems[0]
      : allItems.find((i) => i.to !== "/" && location.pathname.startsWith(i.to)) || null;

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/directory?q=${encodeURIComponent(q)}` : "/directory");
  }

  function onLogout() {
    logout().then(() => navigate("/login"));
  }

  const initials = `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`.toUpperCase() || "U";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-ink-950 dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-ink-900 lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-slate-100 px-5 dark:border-slate-800">
          <Brand />
        </div>
        <NavItems />
        <div className="shrink-0 border-t border-slate-100 p-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {initials}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                {user?.firstName} {user?.lastName}
              </div>
              <div className="truncate text-[11px] capitalize text-slate-500">{user?.role}</div>
            </div>
            <button onClick={onLogout} title="Log out" className="btn-icon h-8 w-8">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <aside className="animate-fade-up absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-2xl dark:bg-ink-900">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800">
              <Brand />
              <button className="btn-icon" onClick={() => setMenuOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <NavItems onNavigate={() => setMenuOpen(false)} />
            <div className="shrink-0 border-t border-slate-100 p-3 dark:border-slate-800">
              <button onClick={onLogout} className="btn-secondary w-full">
                <LogOut size={15} /> Log out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-ink-900/80 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button className="btn-icon lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <Menu size={18} />
            </button>
            <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
              {current?.label || "NaijaBiz"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <form onSubmit={onSearch} className="hidden sm:block">
              <div className="relative">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search businesses…"
                  className="input h-9 w-56 rounded-xl py-0 pl-9 pr-3 text-sm md:w-72"
                />
              </div>
            </form>
            <button onClick={toggle} className="btn-icon" title={dark ? "Light mode" : "Dark mode"}>
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <div className="mx-1 hidden h-6 w-px bg-slate-200 dark:bg-slate-700 sm:block" />
            <div className="hidden items-center gap-2.5 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {initials}
              </div>
              <div className="text-left text-xs leading-tight">
                <div className="font-medium text-slate-800 dark:text-slate-100">
                  {user?.firstName} {user?.lastName}
                </div>
                <div className="capitalize text-slate-500">{user?.role}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          <div key={location.pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
