import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Activity, CalendarClock, Settings as SettingsIcon } from "lucide-react";
import api from "../api/client";
import { Badge, PageHeader, toneForStatus } from "../components/ui";

export default function Settings() {
  const [schedules, setSchedules] = useState<Array<{ id: number; name: string; cronExpr: string; enabled: boolean; lastRunAt?: string }>>([]);
  const [health, setHealth] = useState<Record<string, string>>({});

  useEffect(() => {
    api.get("/health").then((r) => setHealth(r.data)).catch(() => {});
    api.get("/api/schedules").then((r) => setSchedules(r.data)).catch(() => setSchedules([]));
  }, []);

  async function toggle(id: number, enabled: boolean) {
    await api.patch(`/api/schedules/${id}`, { enabled });
    toast.success("Schedule updated");
    const { data } = await api.get("/api/schedules");
    setSchedules(data);
  }

  return (
    <div className="space-y-5">
      <PageHeader icon={SettingsIcon} title="Settings" subtitle="System health and automatic collection schedules." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card-pad flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <Activity size={18} />
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">API health</div>
              <div className="mt-0.5 font-semibold capitalize">{health.status || "unknown"}</div>
            </div>
          </div>
          <Badge tone={toneForStatus(health.status)}>{health.status || "unknown"}</Badge>
        </div>
        <div className="card-pad flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
              <SettingsIcon size={18} />
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Database</div>
              <div className="mt-0.5 font-semibold capitalize">{health.database || "unknown"}</div>
            </div>
          </div>
          <Badge tone={toneForStatus(health.database)}>{health.database || "unknown"}</Badge>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
            <CalendarClock size={18} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-800 dark:text-slate-100">Automatic collection schedules</h2>
            <p className="text-sm text-slate-500">
              Disabled by default so the system does not repeatedly query Overpass without an operator decision.
            </p>
          </div>
        </div>
        <div className="space-y-2">
          {schedules.length === 0 && (
            <div className="card p-5 text-sm text-slate-500">No schedules found, or you lack permission to view them.</div>
          )}
          {schedules.map((s) => (
            <div key={s.id} className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
              <div>
                <div className="flex items-center gap-2 font-medium">
                  {s.name}
                  <Badge tone={s.enabled ? "emerald" : "slate"}>{s.enabled ? "enabled" : "disabled"}</Badge>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">{s.cronExpr}</code> · last run {s.lastRunAt ? new Date(s.lastRunAt).toLocaleString() : "never"}
                </div>
              </div>
              <button onClick={() => toggle(s.id, !s.enabled)} className="btn-secondary btn-sm">
                {s.enabled ? "Disable" : "Enable"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
