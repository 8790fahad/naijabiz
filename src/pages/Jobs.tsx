import { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Download,
  FileCode2,
  FileSpreadsheet,
  Pause,
  Play,
  Radio,
  Square,
  Timer,
} from "lucide-react";
import api from "../api/client";
import { Badge, EmptyState, PageHeader, Spinner, cn, toneForStatus } from "../components/ui";

type Job = {
  id: string;
  type: string;
  status: string;
  progressDone: number;
  progressTotal: number;
  savedCount: number;
  discoveredCount: number;
  failedCount: number;
  coverageNote?: string;
  errorMessage?: string;
  config?: { categorySlugs?: string[]; sourceSlug?: string; mode?: string; stateCode?: string };
};

type JobBusiness = {
  id: string;
  name: string;
  phone?: string | null;
  website?: string | null;
  city?: string | null;
  BusinessCategory?: { name: string } | null;
  NigerianState?: { name: string } | null;
};

type ExportInfo = { id: string; format: string; status: string; rowCount?: number };

type Source = { id: number; slug: string; name: string; enabled: boolean };
type Category = { slug: string; name: string; Industry?: { name: string; slug: string } };
type State = { code: string; name: string };

export default function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ job: Job; tasks: Array<{ id: string; type: string; status: string; lastError?: string }> } | null>(null);

  const [businesses, setBusinesses] = useState<JobBusiness[]>([]);
  const [bizCount, setBizCount] = useState(0);
  const [exportInfo, setExportInfo] = useState<ExportInfo | null>(null);

  const [sources, setSources] = useState<Source[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [states, setStates] = useState<State[]>([]);

  const [scope, setScope] = useState<"nationwide" | "state">("state");
  const [stateCode, setStateCode] = useState("LA");
  const [sourceSlug, setSourceSlug] = useState("osm-overpass");
  const [mode, setMode] = useState("full");
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [starting, setStarting] = useState(false);

  async function load() {
    const { data } = await api.get("/api/collection-jobs");
    setJobs(data);
  }
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!active) return;
    api.get(`/api/collection-jobs/${active}`).then((r) => setDetail(r.data));
  }, [active, jobs]);

  useEffect(() => {
    setBusinesses([]);
    setBizCount(0);
    setExportInfo(null);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    api
      .get(`/api/collection-jobs/${active}/businesses`, { params: { pageSize: 50 } })
      .then((r) => {
        setBusinesses(r.data.rows || []);
        setBizCount(r.data.count || 0);
      })
      .catch(() => {});
  }, [active, detail?.job.savedCount, detail?.job.status]);

  useEffect(() => {
    if (!exportInfo || exportInfo.status === "completed" || exportInfo.status === "failed") return;
    const t = setInterval(async () => {
      try {
        const { data } = await api.get("/api/exports");
        const found = (data as ExportInfo[]).find((e) => e.id === exportInfo.id);
        if (found) setExportInfo(found);
      } catch {
        // ignore polling error
      }
    }, 3000);
    return () => clearInterval(t);
  }, [exportInfo]);

  async function exportJob(jobId: string, format: string) {
    try {
      const { data } = await api.post(`/api/collection-jobs/${jobId}/export`, { format });
      setExportInfo(data);
      toast.success("Export queued");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Failed to queue export");
    }
  }

  async function downloadExport(exp: ExportInfo) {
    const res = await api.get(`/api/exports/${exp.id}/download`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `naijabiz-job-${active}-${exp.id}.${exp.format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    Promise.all([
      api.get("/api/sources"),
      api.get("/api/categories"),
      api.get("/api/locations/states"),
    ])
      .then(([s, c, st]) => {
        setSources(s.data);
        setCategories(c.data);
        setStates(st.data);
      })
      .catch(() => {});
  }, []);

  async function act(id: string, action: string) {
    await api.post(`/api/collection-jobs/${id}/${action}`);
    toast.success(action);
    load();
  }

  async function startJob(e: FormEvent) {
    e.preventDefault();
    setStarting(true);
    try {
      const payload: Record<string, unknown> = {
        sourceSlug,
        mode,
        categorySlugs: selectedCats,
      };
      if (scope === "state") {
        payload.stateCode = stateCode;
        await api.post("/api/collection-jobs/state", payload);
      } else {
        await api.post("/api/collection-jobs/nationwide", payload);
      }
      toast.success("Job queued");
      await load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Failed to start job");
    } finally {
      setStarting(false);
    }
  }

  const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name || slug;

  function toggleCat(slug: string) {
    setSelectedCats((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  }

  const grouped: Record<string, Category[]> = {};
  for (const c of categories) {
    const key = c.Industry?.name || "Other";
    grouped[key] = grouped[key] || [];
    grouped[key].push(c);
  }

  const pct = detail?.job.progressTotal
    ? Math.min(100, (detail.job.progressDone / detail.job.progressTotal) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Radio}
        title="Collection jobs"
        subtitle="Run scraping jobs by state or nationwide, choose a source and pick the business categories to collect."
      />

      <form onSubmit={startJob} className="card-pad">
        <h2 className="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-100">Start a new job</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">Scope</label>
            <select className="input" value={scope} onChange={(e) => setScope(e.target.value as "nationwide" | "state")}>
              <option value="state">Single state</option>
              <option value="nationwide">Nationwide</option>
            </select>
          </div>
          {scope === "state" && (
            <div>
              <label className="label">State</label>
              <select className="input" value={stateCode} onChange={(e) => setStateCode(e.target.value)}>
                {states.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="label">Source</label>
            <select className="input" value={sourceSlug} onChange={(e) => setSourceSlug(e.target.value)}>
              {sources
                .filter((s) => s.enabled)
                .map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="label">Mode</label>
            <select className="input" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="full">Full</option>
              <option value="incremental">Incremental</option>
            </select>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Business categories{" "}
              <span className="font-normal text-slate-400">
                {selectedCats.length ? `· ${selectedCats.length} selected` : "· leave empty for all"}
              </span>
            </label>
            {selectedCats.length > 0 && (
              <button type="button" onClick={() => setSelectedCats([])} className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400">
                Clear all
              </button>
            )}
          </div>
          <div className="scroll-thin max-h-56 overflow-auto rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            {Object.entries(grouped).map(([industry, cats]) => (
              <div key={industry} className="mb-4 last:mb-0">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{industry}</div>
                <div className="flex flex-wrap gap-1.5">
                  {cats.map((c) => {
                    const on = selectedCats.includes(c.slug);
                    return (
                      <button
                        type="button"
                        key={c.slug}
                        onClick={() => toggleCat(c.slug)}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs transition",
                          on
                            ? "border-emerald-500 bg-emerald-50 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                            : "border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        )}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {categories.length === 0 && <p className="text-xs text-slate-500">No categories loaded.</p>}
          </div>
        </div>

        <div className="mt-5">
          <button type="submit" disabled={starting} className="btn-primary">
            {starting ? <Spinner /> : <Play size={14} />}
            {starting ? "Queuing…" : "Start job"}
          </button>
        </div>
      </form>

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">Recent jobs</h2>
          <div className="scroll-thin max-h-[640px] space-y-2.5 overflow-auto pr-1">
            {jobs.length === 0 && (
              <div className="card">
                <EmptyState icon={Radio} title="No jobs yet" text="Start a job above to see it here." />
              </div>
            )}
            {jobs.map((j) => {
              const jp = j.progressTotal ? Math.min(100, (j.progressDone / j.progressTotal) * 100) : 0;
              return (
                <button
                  key={j.id}
                  onClick={() => setActive(j.id)}
                  className={cn(
                    "card card-hover block w-full p-4 text-left text-sm",
                    active === j.id && "border-emerald-500 ring-2 ring-emerald-500/20 dark:border-emerald-500"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium capitalize">{j.type.replaceAll("_", " ")}</span>
                    <Badge tone={toneForStatus(j.status)}>{j.status}</Badge>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
                    <span>
                      {j.progressDone}/{j.progressTotal} tasks
                    </span>
                    <span>saved {j.savedCount}</span>
                    {j.config?.mode && <span>{j.config.mode}</span>}
                    {j.config?.stateCode && <span>{j.config.stateCode}</span>}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {j.config?.categorySlugs?.length
                      ? `Categories: ${j.config.categorySlugs.map(categoryName).join(", ")}`
                      : "Categories: all"}
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{ width: `${jp}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card-pad self-start">
          {!detail && (
            <EmptyState icon={Timer} title="Select a job" text="Pick a job on the left to see its progress, collected businesses and exports." />
          )}
          {detail && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold capitalize text-slate-900 dark:text-white">
                    {detail.job.type.replaceAll("_", " ")}
                  </h2>
                  {detail.job.coverageNote && <p className="mt-1 text-sm text-slate-500">{detail.job.coverageNote}</p>}
                  <p className="mt-1 text-xs text-slate-400">
                    {detail.job.config?.categorySlugs?.length
                      ? `Categories: ${detail.job.config.categorySlugs.map(categoryName).join(", ")}`
                      : "Categories: all"}
                  </p>
                </div>
                <Badge tone={toneForStatus(detail.job.status)}>{detail.job.status}</Badge>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                  <span>
                    {detail.job.progressDone}/{detail.job.progressTotal} tasks
                  </span>
                  <span>{Math.round(pct)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>Saved {detail.job.savedCount}</span>
                  <span>Discovered {detail.job.discoveredCount}</span>
                  <span>Failed {detail.job.failedCount}</span>
                </div>
                {detail.job.errorMessage && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{detail.job.errorMessage}</p>}
              </div>

              <div className="my-4 flex flex-wrap gap-2">
                <button onClick={() => act(detail.job.id, "pause")} className="btn-secondary btn-sm">
                  <Pause size={13} /> Pause
                </button>
                <button onClick={() => act(detail.job.id, "resume")} className="btn-secondary btn-sm">
                  <Play size={13} /> Resume
                </button>
                <button onClick={() => act(detail.job.id, "cancel")} className="btn-danger btn-sm">
                  <Square size={13} /> Stop
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold">Collected businesses ({bizCount})</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button onClick={() => exportJob(detail.job.id, "csv")} className="btn-secondary btn-sm">
                      <Download size={12} /> CSV
                    </button>
                    <button onClick={() => exportJob(detail.job.id, "xlsx")} className="btn-secondary btn-sm">
                      <FileSpreadsheet size={12} /> Excel
                    </button>
                    <button onClick={() => exportJob(detail.job.id, "json")} className="btn-secondary btn-sm">
                      <FileCode2 size={12} /> JSON
                    </button>
                  </div>
                </div>
                {exportInfo && (
                  <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                    <span>
                      Export {exportInfo.format.toUpperCase()}
                    </span>
                    <Badge tone={toneForStatus(exportInfo.status)}>{exportInfo.status}</Badge>
                    {exportInfo.status === "completed" && (
                      <button onClick={() => downloadExport(exportInfo)} className="font-medium text-emerald-700 underline dark:text-emerald-400">
                        Download
                      </button>
                    )}
                  </div>
                )}
                {businesses.length === 0 && <p className="text-xs text-slate-500">No businesses collected by this job yet.</p>}
                {businesses.length > 0 && (
                  <ul className="scroll-thin max-h-64 divide-y divider overflow-auto pr-1 text-xs">
                    {businesses.map((b) => (
                      <li key={b.id} className="py-2 first:pt-0 last:pb-0">
                        <div className="font-medium text-slate-800 dark:text-slate-100">{b.name}</div>
                        <div className="mt-0.5 text-slate-500">
                          {[b.BusinessCategory?.name, b.city, b.NigerianState?.name, b.phone, b.website].filter(Boolean).join(" · ")}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Tasks</h3>
                <ul className="scroll-thin max-h-52 space-y-1 overflow-auto pr-1 text-xs">
                  {detail.tasks.length === 0 && <li className="text-slate-500">No tasks recorded yet.</li>}
                  {detail.tasks.map((t) => (
                    <li key={t.id} className="flex items-center gap-2">
                      <Badge tone={toneForStatus(t.status)}>{t.status}</Badge>
                      <span className="text-slate-600 dark:text-slate-300">{t.type}</span>
                      {t.lastError && <span className="truncate text-red-500">· {t.lastError}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
