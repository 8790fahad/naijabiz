import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Building2, Database, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const points = [
  { icon: Database, title: "Trusted sources", text: "Collect from configured, licence-checked data sources." },
  { icon: ShieldCheck, title: "Verify every record", text: "Check businesses against CAC and keep an audit trail." },
  { icon: Building2, title: "Clean directory", text: "Review duplicates and export verified business data." },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@naijabiz.local");
  const [password, setPassword] = useState("ChangeMeNow!");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-ink-950">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-950 to-slate-950 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-sm font-bold text-white shadow-lg">
            NB
          </div>
          <div>
            <div className="text-sm font-semibold">NaijaBiz</div>
            <div className="text-xs uppercase tracking-widest text-emerald-300">Intelligence</div>
          </div>
        </div>
        <div className="relative">
          <h1 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">
            The Nigerian business directory, built on clean data.
          </h1>
          <div className="mt-10 space-y-5">
            {points.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-300">
                    <Icon size={18} />
                  </div>
                  <div>
                    <div className="text-sm font-medium">{p.title}</div>
                    <div className="text-sm text-slate-400">{p.text}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="relative text-xs text-slate-500">© {new Date().getFullYear()} NaijaBiz Intelligence</div>
      </div>

      {/* Form panel */}
      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <form onSubmit={onSubmit} className="animate-fade-up w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 font-bold text-white">NB</div>
            <h1 className="text-xl font-semibold">NaijaBiz Intelligence</h1>
            <p className="text-sm text-slate-500">Nigerian business directory platform</p>
          </div>

          <div className="card-pad p-8">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">Sign in to continue to your workspace.</p>

            <div className="mt-6 space-y-4">
              <div>
                <label className="label">Email</label>
                <div className="relative">
                  <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    className="input pl-9"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <Lock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    className="input pl-9 pr-10"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-primary mt-2 w-full py-2.5">
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </div>
          </div>
          <p className="mt-6 text-center text-xs text-slate-400">Access is limited to authorised operators.</p>
        </form>
      </div>
    </div>
  );
}
