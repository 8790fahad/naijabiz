import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/client";

export default function Exports() {
  const [jobs, setJobs] = useState<Array<{ id: string; format: string; status: string; rowCount: number }>>([]);
  const [format, setFormat] = useState("xlsx");
  const [stateCode, setStateCode] = useState("");

  async function load() {
    const { data } = await api.get("/api/exports");
    setJobs(data);
  }
  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  async function create() {
    await api.post("/api/exports", { format, filters: stateCode ? { stateCode } : {} });
    toast.success("Export queued");
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Exports</h1>
      <div className="flex gap-2">
        <select value={format} onChange={(e) => setFormat(e.target.value)} className="rounded border px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="xlsx">Excel</option>
          <option value="csv">CSV</option>
          <option value="json">JSON</option>
        </select>
        <input value={stateCode} onChange={(e) => setStateCode(e.target.value)} placeholder="State code e.g. LA" className="rounded border px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" />
        <button onClick={create} className="rounded bg-emerald-600 px-3 py-1.5 text-sm text-white">Queue export</button>
      </div>
      <div className="rounded-xl border bg-white dark:border-slate-800 dark:bg-ink-900">
        {jobs.map((j) => (
          <div key={j.id} className="flex items-center justify-between border-b px-4 py-3 text-sm last:border-0 dark:border-slate-800">
            <span>{j.format.toUpperCase()} · {j.status} · {j.rowCount} rows</span>
            {j.status === "completed" && (
              <button
                className="text-emerald-700"
                onClick={async () => {
                  const res = await api.get(`/api/exports/${j.id}/download`, { responseType: "blob" });
                  const url = URL.createObjectURL(res.data);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `naijabiz-${j.id}.${j.format}`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Download
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
