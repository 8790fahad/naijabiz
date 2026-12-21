import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/client";

type Source = {
  id: number;
  slug: string;
  name: string;
  sourceUrl?: string;
  sourceType: string;
  adapterKey: string;
  apiConfig?: { apiKey?: string; [key: string]: unknown };
  rateLimitPerMinute: number;
  minIntervalMs: number;
  licenceStatus: string;
  robotsTxtStatus: string;
  enabled: boolean;
  health: string;
  notes?: string;
};

const emptyForm = {
  name: "",
  sourceUrl: "",
  rateLimitPerMinute: 6,
  minIntervalMs: 8000,
  notes: "",
  enabled: true,
  apiKey: "",
};

export default function Sources() {
  const [rows, setRows] = useState<Source[]>([]);
  const [editing, setEditing] = useState<Source | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function load() {
    const { data } = await api.get("/api/sources");
    setRows(data);
  }
  useEffect(() => {
    load();
  }, []);

  function openConfig(s: Source) {
    setEditing(s);
    setForm({
      name: s.name || "",
      sourceUrl: s.sourceUrl || "",
      rateLimitPerMinute: s.rateLimitPerMinute || 6,
      minIntervalMs: s.minIntervalMs || 8000,
      notes: s.notes || "",
      enabled: s.enabled,
      apiKey: "",
    });
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    try {
      const patch: Record<string, unknown> = {
        name: form.name,
        sourceUrl: form.sourceUrl || null,
        rateLimitPerMinute: Number(form.rateLimitPerMinute),
        minIntervalMs: Number(form.minIntervalMs),
        notes: form.notes,
        enabled: form.enabled,
      };
      if (form.apiKey.trim()) {
        patch.apiConfig = { apiKey: form.apiKey.trim() };
      }
      await api.patch(`/api/sources/${editing.id}`, patch);
      toast.success("Source configured");
      setEditing(null);
      await load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(id: number, enabled: boolean) {
    await api.patch(`/api/sources/${id}`, { enabled });
    toast.success("Source updated");
    await load();
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Data sources</h1>
      <p className="mb-4 text-sm text-slate-500">
        API secrets are never sent to the browser. Google Places stays unconfigured until a server-side key is set.
      </p>
      <div className="space-y-3">
        {rows.map((s) => (
          <div key={s.id} className="rounded-xl border bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{s.name}</div>
                <div className="text-xs text-slate-500">
                  {s.sourceType} · licence {s.licenceStatus} · robots {s.robotsTxtStatus} · {s.health}
                </div>
                {s.sourceUrl && <div className="mt-1 text-xs text-slate-400">{s.sourceUrl}</div>}
              </div>
              <div className="flex gap-2">
                <button onClick={() => openConfig(s)} className="rounded border px-3 py-1 text-sm dark:border-slate-700">
                  Configure
                </button>
                <button onClick={() => toggle(s.id, !s.enabled)} className="rounded border px-3 py-1 text-sm dark:border-slate-700">
                  {s.enabled ? "Disable" : "Enable"}
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-500">{s.notes || ""}</p>
            <div className="mt-1 text-xs text-slate-400">
              Rate {s.rateLimitPerMinute}/min · interval {s.minIntervalMs}ms
              {s.apiConfig?.apiKey ? " · API key stored" : ""}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-5 dark:bg-ink-900">
            <h2 className="mb-3 text-lg font-semibold">Configure {editing.name}</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-500">Name</label>
                <input className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="text-xs text-slate-500">Source URL</label>
                <input className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-500">Rate limit / min</label>
                  <input type="number" className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={form.rateLimitPerMinute} onChange={(e) => setForm({ ...form, rateLimitPerMinute: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="text-xs text-slate-500">Min interval (ms)</label>
                  <input type="number" className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={form.minIntervalMs} onChange={(e) => setForm({ ...form, minIntervalMs: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500">API key (stored on server, optional)</label>
                <input type="password" className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder={editing.apiConfig?.apiKey ? "Stored on server — enter to replace" : "Enter API key"} value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} />
              </div>
              <div>
                <label className="text-xs text-slate-500">Notes</label>
                <textarea className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
                Enabled
              </label>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="rounded border px-3 py-2 text-sm dark:border-slate-700">Cancel</button>
              <button onClick={save} disabled={saving} className="rounded bg-emerald-600 px-3 py-2 text-sm text-white disabled:opacity-60">
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
