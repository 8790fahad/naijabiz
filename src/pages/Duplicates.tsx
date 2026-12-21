import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/client";

export default function Duplicates() {
  const [rows, setRows] = useState<Array<{ id: string; score: number; reasons: string[]; business: { id: string; name: string; completenessScore: number }; match: { id: string; name: string; completenessScore: number } }>>([]);

  async function load() {
    const { data } = await api.get("/api/duplicates");
    setRows(data);
  }
  useEffect(() => {
    load();
  }, []);

  async function merge(id: string) {
    if (!confirm("Merge these records? The more complete record is kept.")) return;
    await api.post(`/api/duplicates/${id}/merge`);
    toast.success("Merged");
    load();
  }
  async function dismiss(id: string) {
    await api.post(`/api/duplicates/${id}/dismiss`);
    load();
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Duplicate review</h1>
      <p className="mb-4 text-sm text-slate-500">Uncertain matches are never merged automatically.</p>
      {rows.length === 0 && <p className="text-slate-500">No pending candidates.</p>}
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.id} className="rounded-xl border bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
            <div className="grid gap-3 md:grid-cols-2 text-sm">
              <div>
                <div className="font-medium">{r.business.name}</div>
                <div className="text-xs text-slate-500">Score {r.business.completenessScore}%</div>
              </div>
              <div>
                <div className="font-medium">{r.match.name}</div>
                <div className="text-xs text-slate-500">Score {r.match.completenessScore}%</div>
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-500">Match {r.score}% · {r.reasons?.join(", ")}</div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => merge(r.id)} className="rounded bg-emerald-600 px-3 py-1 text-sm text-white">Merge</button>
              <button onClick={() => dismiss(r.id)} className="rounded border px-3 py-1 text-sm dark:border-slate-700">Not a duplicate</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
