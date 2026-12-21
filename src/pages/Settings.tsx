import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/client";

export default function Settings() {
  const [schedules, setSchedules] = useState<Array<{ id: number; name: string; cronExpr: string; enabled: boolean; lastRunAt?: string }>>([]);
  const [health, setHealth] = useState<Record<string, string>>({});

  useEffect(() => {
    api.get("/health").then((r) => setHealth(r.data));
    api.get("/api/schedules").then((r) => setSchedules(r.data)).catch(() => setSchedules([]));
  }, []);

  async function toggle(id: number, enabled: boolean) {
    await api.patch(`/api/schedules/${id}`, { enabled });
    toast.success("Schedule updated");
    const { data } = await api.get("/api/schedules");
    setSchedules(data);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <div className="rounded-xl border bg-white p-4 text-sm dark:border-slate-800 dark:bg-ink-900">
        <div>API health: {health.status || "unknown"}</div>
        <div>Database: {health.database || "unknown"}</div>
      </div>
      <div>
        <h2 className="mb-2 font-semibold">Automatic collection schedules</h2>
        <p className="mb-3 text-sm text-slate-500">Disabled by default so the system does not repeatedly query Overpass without an operator decision.</p>
        {schedules.map((s) => (
          <div key={s.id} className="mb-2 flex items-center justify-between rounded-lg border bg-white px-4 py-3 text-sm dark:border-slate-800 dark:bg-ink-900">
            <div>
              <div className="font-medium">{s.name}</div>
              <div className="text-xs text-slate-500">{s.cronExpr} · last {s.lastRunAt || "never"}</div>
            </div>
            <button onClick={() => toggle(s.id, !s.enabled)} className="rounded border px-3 py-1 dark:border-slate-700">{s.enabled ? "Disable" : "Enable"}</button>
          </div>
        ))}
      </div>
    </div>
  );
}
