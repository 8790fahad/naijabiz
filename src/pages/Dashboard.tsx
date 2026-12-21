import { useEffect, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Pie, PieChart, Cell } from "recharts";
import toast from "react-hot-toast";
import api from "../api/client";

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

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value ?? 0}</div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState<Dash | null>(null);
  const [busy, setBusy] = useState(false);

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
    return <div className="animate-pulse space-y-4">{[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />)}</div>;
  }

  const t = data.totals;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Operations dashboard</h1>
          <p className="max-w-2xl text-sm text-slate-500">{data.coverage}</p>
        </div>
        <button
          onClick={startNationwide}
          disabled={busy}
          className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {busy ? "Queuing…" : "Start Nationwide Extraction"}
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Businesses collected" value={t.businesses} />
        <Stat label="Public phone numbers" value={t.withPhone} />
        <Stat label="Websites" value={t.withWebsite} />
        <Stat label="Public emails" value={t.withEmail} />
        <Stat label="Discovered (7 days)" value={t.newlyDiscovered} />
        <Stat label="Duplicate candidates" value={t.duplicates} />
        <Stat label="Jobs running" value={data.jobStats.running} />
        <Stat label="Jobs failed" value={data.jobStats.failed} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
          <h2 className="mb-3 text-sm font-semibold">Businesses by state</h2>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={data.byState.slice(0, 12)}>
                <XAxis dataKey="state" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
          <h2 className="mb-3 text-sm font-semibold">Businesses by industry</h2>
          <div className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data.byIndustry} dataKey="count" nameKey="industry" innerRadius={50} outerRadius={90}>
                  {data.byIndustry.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
          <h2 className="mb-3 text-sm font-semibold">Collection jobs</h2>
          <div className="space-y-2 text-sm">
            {data.jobs.length === 0 && <p className="text-slate-500">No jobs yet. Start nationwide extraction to collect OSM data.</p>}
            {data.jobs.map((j) => (
              <div key={j.id} className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                <div className="flex justify-between">
                  <span className="font-medium">{j.type.replaceAll("_", " ")}</span>
                  <span className="uppercase text-xs text-slate-500">{j.status}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {j.progressDone}/{j.progressTotal} tasks · saved {j.savedCount} · discovered {j.discoveredCount} · failed {j.failedCount}
                </div>
                <div className="mt-2 h-1.5 rounded bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-1.5 rounded bg-emerald-500"
                    style={{ width: `${j.progressTotal ? (j.progressDone / j.progressTotal) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
          <h2 className="mb-3 text-sm font-semibold">Source coverage</h2>
          <ul className="space-y-2 text-sm">
            {data.sourceStats.map((s) => (
              <li key={s.slug} className="flex items-center justify-between">
                <span>
                  {s.name}
                  <span className="ml-2 text-xs text-slate-500">
                    {s.enabled ? s.health : "disabled"}
                  </span>
                </span>
                <span className="font-medium">{s.count}</span>
              </li>
            ))}
          </ul>
          <h2 className="mb-2 mt-6 text-sm font-semibold">Recent activity</h2>
          <ul className="max-h-48 space-y-1 overflow-auto text-xs text-slate-500">
            {data.recentLogs.map((l) => (
              <li key={l.id}>
                <span className="uppercase">{l.level}</span> — {l.message}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
