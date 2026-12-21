import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/client";

export default function Sources() {
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  useEffect(() => {
    api.get("/api/sources").then((r) => setRows(r.data));
  }, []);

  async function toggle(id: number, enabled: boolean) {
    await api.patch(`/api/sources/${id}`, { enabled });
    toast.success("Source updated");
    const { data } = await api.get("/api/sources");
    setRows(data);
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Data sources</h1>
      <p className="mb-4 text-sm text-slate-500">API secrets are never sent to the browser. Google Places stays unconfigured until a server-side key is set.</p>
      <div className="space-y-3">
        {rows.map((s) => (
          <div key={String(s.id)} className="rounded-xl border bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{String(s.name)}</div>
                <div className="text-xs text-slate-500">
                  {String(s.sourceType)} · licence {String(s.licenceStatus)} · robots {String(s.robotsTxtStatus)} · {String(s.health)}
                </div>
              </div>
              <button onClick={() => toggle(Number(s.id), !s.enabled)} className="rounded border px-3 py-1 text-sm dark:border-slate-700">
                {s.enabled ? "Disable" : "Enable"}
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-500">{String(s.notes || "")}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
