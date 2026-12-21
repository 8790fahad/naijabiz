import { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/client";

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

type Source = { id: number; slug: string; name: string; enabled: boolean };
type Category = { slug: string; name: string; Industry?: { name: string; slug: string } };
type State = { code: string; name: string };

export default function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ job: Job; tasks: Array<{ id: string; type: string; status: string; lastError?: string }> } | null>(null);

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

  function toggleCat(slug: string) {
    setSelectedCats((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  }

  const grouped: Record<string, Category[]> = {};
  for (const c of categories) {
    const key = c.Industry?.name || "Other";
    grouped[key] = grouped[key] || [];
    grouped[key].push(c);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Collection jobs</h1>

      <form onSubmit={startJob} className="rounded-xl border bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
        <h2 className="mb-3 text-sm font-semibold">Start a new job</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-xs text-slate-500">Scope</label>
            <select className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={scope} onChange={(e) => setScope(e.target.value as "nationwide" | "state")}>
              <option value="state">Single state</option>
              <option value="nationwide">Nationwide</option>
            </select>
          </div>
          {scope === "state" && (
            <div>
              <label className="text-xs text-slate-500">State</label>
              <select className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={stateCode} onChange={(e) => setStateCode(e.target.value)}>
                {states.map((s) => (
                  <option key={s.code} value={s.code}>{s.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="text-xs text-slate-500">Source</label>
            <select className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={sourceSlug} onChange={(e) => setSourceSlug(e.target.value)}>
              {sources.filter((s) => s.enabled).map((s) => (
                <option key={s.slug} value={s.slug}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500">Mode</label>
            <select className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="full">Full</option>
              <option value="incremental">Incremental</option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-500">Business categories (leave empty for all)</label>
            <button type="button" onClick={() => setSelectedCats([])} className="text-xs text-emerald-600">Clear</button>
          </div>
          <div className="max-h-48 overflow-auto rounded border p-3 dark:border-slate-700">
            {Object.entries(grouped).map(([industry, cats]) => (
              <div key={industry} className="mb-3">
                <div className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">{industry}</div>
                <div className="flex flex-wrap gap-2">
                  {cats.map((c) => (
                    <label key={c.slug} className="flex items-center gap-1 text-xs">
                      <input type="checkbox" checked={selectedCats.includes(c.slug)} onChange={() => toggleCat(c.slug)} />
                      {c.name}
                    </label>
                  ))}
                </div>
              </div>
            ))}
            {categories.length === 0 && <p className="text-xs text-slate-500">No categories loaded.</p>}
          </div>
        </div>

        <div className="mt-4">
          <button type="submit" disabled={starting} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
            {starting ? "Queuing…" : "Start job"}
          </button>
        </div>
      </form>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="space-y-2">
            {jobs.length === 0 && <p className="text-sm text-slate-500">No jobs yet.</p>}
            {jobs.map((j) => (
              <button key={j.id} onClick={() => setActive(j.id)} className="block w-full rounded-xl border bg-white p-3 text-left text-sm dark:border-slate-800 dark:bg-ink-900">
                <div className="flex justify-between">
                  <span className="font-medium">{j.type.replaceAll("_", " ")}</span>
                  <span className="uppercase text-xs">{j.status}</span>
                </div>
                <div className="text-xs text-slate-500">
                  {j.progressDone}/{j.progressTotal} · saved {j.savedCount}
                  {j.config?.categorySlugs?.length ? ` · ${j.config.categorySlugs.length} categories` : " · all categories"}
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-xl border bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
          {!detail && <p className="text-sm text-slate-500">Select a job</p>}
          {detail && (
            <>
              <p className="text-sm text-slate-500">{detail.job.coverageNote}</p>
              {detail.job.config?.categorySlugs?.length ? (
                <p className="mt-1 text-xs text-slate-400">Categories: {detail.job.config.categorySlugs.join(", ")}</p>
              ) : null}
              <div className="my-3 flex gap-2">
                <button onClick={() => act(detail.job.id, "pause")} className="rounded border px-3 py-1 text-sm dark:border-slate-700">Pause</button>
                <button onClick={() => act(detail.job.id, "resume")} className="rounded border px-3 py-1 text-sm dark:border-slate-700">Resume</button>
                <button onClick={() => act(detail.job.id, "cancel")} className="rounded border px-3 py-1 text-sm text-red-600 dark:border-slate-700">Stop</button>
              </div>
              <ul className="max-h-[480px] space-y-1 overflow-auto text-xs">
                {detail.tasks.map((t) => (
                  <li key={t.id}>{t.type} — {t.status} {t.lastError ? `· ${t.lastError}` : ""}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
