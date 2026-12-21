import { useEffect, useState } from "react";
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
};

export default function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ job: Job; tasks: Array<{ id: string; type: string; status: string; lastError?: string }> } | null>(null);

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

  async function act(id: string, action: string) {
    await api.post(`/api/collection-jobs/${id}/${action}`);
    toast.success(action);
    load();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        <h1 className="mb-3 text-2xl font-semibold">Collection jobs</h1>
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
  );
}
