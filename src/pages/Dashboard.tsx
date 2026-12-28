import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Pie, PieChart, Cell, Legend } from "recharts";
import toast from "react-hot-toast";
import {
  Activity,
  AlertTriangle,
  Building2,
  GitMerge,
  Globe,
  LayoutDashboard,
  Mail,
  Phone,
  Radio,
  Rocket,
  Sparkles,
} from "lucide-react";
import api from "../api/client";
import { useTheme } from "../context/ThemeContext";
import { Badge, EmptyState, PageHeader, StatCard, toneForStatus } from "../components/ui";

const COLORS = ["#059669", "#0ea5e9", "#f59e0b", "#8b5cf6", "#ef4444", "#14b8a6", "#64748b"];

type Dash = {
  totals: Record<string, number>;
  byState: { state: string; count: number }[];
  byIndustry: { industry: string; count: number }[];
  jobs: Array<{
    id: string;
    type: string;
    status: string;
    savedCount: number;
    discoveredCount: number;
    failedCount: number;
    progressDone: number;
    progressTotal: number;
  }>;
  jobStats: { successful: number; failed: number; running: number };
  recentLogs: Array<{ id: number; message: string; level: string; createdAt: string }>;
  sourceStats: Array<{ slug: string; name: string; health: string; count: number; enabled: boolean }>;
  coverage: string;
};

export default function Dashboard() {
  const [data, setData] = useState<Dash | null>(null);
  const [busy, setBusy] = useState(false);
  const { dark } = useTheme();

  async function load() {
    const { data: d } = await api.get("/api/dashboard");
    setData(d);
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, []);

  async function startNationwide() {
    setBusy(true);
    try {
      await api.post("/api/collection-jobs/nationwide", { sourceSlug: "osm-overpass" });
      toast.success("Nationwide extraction queued");
      await load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Could not start extraction");
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="h-16 w-72 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  const t = data.totals;
  const tooltipStyle = {
    borderRadius: 12,
    border: `1px solid ${dark ? "#334155" : "#e2e8f0"}`,
    background: dark ? "#111827" : "#ffffff",
    color: dark ? "#f1f5f9" : "#0f172a",
    fontSize: 12,
    boxShadow: "0 8px 24px rgba(15,23,42,.12)",
  };
  const axisColor = dark ? "#94a3b8" : "#64748b";
  const gridColor = dark ? "#1f2937" : "#e2e8f0";

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Operations dashboard"
        subtitle={data.coverage}
        actions={
          <button onClick={startNationwide} disabled={busy} className="btn-primary">
            <Rocket size={15} />
            {busy ? "Queuing…" : "Start Nationwide Extraction"}
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Businesses collected" value={t.businesses} icon={Building2} tone="emerald" />
        <StatCard label="Public phone numbers" value={t.withPhone} icon={Phone} tone="sky" />
        <StatCard label="Websites" value={t.withWebsite} icon={Globe} tone="violet" />
        <StatCard label="Public emails" value={t.withEmail} icon={Mail} tone="amber" />
        <StatCard label="Discovered (7 days)" value={t.newlyDiscovered} icon={Sparkles} tone="emerald" />
        <StatCard label="Duplicate candidates" value={t.duplicates} icon={GitMerge} tone="amber" />
        <StatCard label="Jobs running" value={data.jobStats.running} icon={Radio} tone="sky" />
        <StatCard label="Jobs failed" value={data.jobStats.failed} icon={AlertTriangle} tone="red" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-pad">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Businesses by state</h2>
            <span className="text-xs text-slate-400">Top {Math.min(12, data.byState.length)}</span>
          </div>
          <div className="h-72">
            {data.byState.length === 0 ? (
              <EmptyState icon={Building2} title="No state data yet" text="Collected businesses will appear here." />
            ) : (
              <ResponsiveContainer>
                <BarChart data={data.byState.slice(0, 12)} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="state" tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} interval={0} angle={-25} textAnchor="end" height={50} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: dark ? "rgba(148,163,184,.08)" : "rgba(15,23,42,.04)" }} />
                  <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="card-pad">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Businesses by industry</h2>
          </div>
          <div className="h-72">
            {data.byIndustry.length === 0 ? (
              <EmptyState icon={Activity} title="No industry data yet" text="Collected businesses will appear here." />
            ) : (
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={data.byIndustry}
                    dataKey="count"
                    nameKey="industry"
                    innerRadius={55}
                    outerRadius={92}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {data.byIndustry.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend
                    layout="vertical"
                    align="right"
                    verticalAlign="middle"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 11, color: axisColor, paddingLeft: 8 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-pad">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Collection jobs</h2>
            <Badge tone="slate">{data.jobs.length} total</Badge>
          </div>
          <div className="space-y-2.5">
            {data.jobs.length === 0 && (
              <EmptyState icon={Radio} title="No jobs yet" text="Start nationwide extraction to collect OSM data." />
            )}
            {data.jobs.map((j) => {
              const pct = j.progressTotal ? Math.min(100, (j.progressDone / j.progressTotal) * 100) : 0;
              return (
                <div key={j.id} className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium capitalize">{j.type.replaceAll("_", " ")}</span>
                    <Badge tone={toneForStatus(j.status)}>{j.status}</Badge>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                    <span>
                      {j.progressDone}/{j.progressTotal} tasks
                    </span>
                    <span>saved {j.savedCount}</span>
                    <span>discovered {j.discoveredCount}</span>
                    <span>failed {j.failedCount}</span>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-pad">
          <h2 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-100">Source coverage</h2>
          <ul className="space-y-2.5 text-sm">
            {data.sourceStats.map((s) => (
              <li key={s.slug} className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate">{s.name}</span>
                  <Badge tone={s.enabled ? toneForStatus(s.health) : "slate"}>{s.enabled ? s.health : "disabled"}</Badge>
                </span>
                <span className="font-semibold tabular-nums">{s.count}</span>
              </li>
            ))}
          </ul>

          <h2 className="mb-3 mt-6 text-sm font-semibold text-slate-800 dark:text-slate-100">Recent activity</h2>
          <ul className="scroll-thin max-h-48 space-y-2 overflow-auto pr-1 text-xs text-slate-500">
            {data.recentLogs.length === 0 && <li>No recent activity.</li>}
            {data.recentLogs.map((l) => (
              <li key={l.id} className="flex items-start gap-2">
                <span
                  className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                    l.level === "error"
                      ? "bg-red-500"
                      : l.level === "warn"
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                  }`}
                />
                <span className="leading-relaxed">
                  <span className="font-medium uppercase text-slate-400">{l.level}</span> — {l.message}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
