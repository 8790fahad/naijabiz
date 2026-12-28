import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Database, ExternalLink, Globe, Power, Plus, Settings2, X } from "lucide-react";
import api from "../api/client";
import { Badge, EmptyState, PageHeader, Spinner, toneForStatus } from "../components/ui";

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

const emptyLinkForm = {
  name: "",
  sourceUrl: "",
  notes: "",
};

export default function Sources() {
  const [rows, setRows] = useState<Source[]>([]);
  const [editing, setEditing] = useState<Source | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [linkForm, setLinkForm] = useState(emptyLinkForm);
  const [addingSaving, setAddingSaving] = useState(false);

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

  async function saveLinkSource() {
    if (!linkForm.name.trim() || !linkForm.sourceUrl.trim()) {
      toast.error("Enter a name and a link");
      return;
    }
    setAddingSaving(true);
    try {
      await api.post("/api/sources", {
        name: linkForm.name.trim(),
        sourceUrl: linkForm.sourceUrl.trim(),
        notes: linkForm.notes.trim(),
      });
      toast.success("Website source added");
      setAdding(false);
      setLinkForm(emptyLinkForm);
      await load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Failed to add source");
    } finally {
      setAddingSaving(false);
    }
  }

  async function toggle(id: number, enabled: boolean) {
    await api.patch(`/api/sources/${id}`, { enabled });
    toast.success("Source updated");
    await load();
  }

  return (
    <div>
      <PageHeader
        icon={Database}
        title="Data sources"
        subtitle="Configure where business data comes from, how fast it is fetched, and API keys. Secrets stay on the server and are never sent to the browser."
        actions={
          <button
            onClick={() => {
              setLinkForm(emptyLinkForm);
              setAdding(true);
            }}
            className="btn-primary"
          >
            <Plus size={15} /> Add website link
          </button>
        }
      />

      {rows.length === 0 && (
        <div className="card">
          <EmptyState icon={Database} title="No sources configured" text="Add a website link to start collecting businesses." />
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {rows.map((s) => (
          <div key={s.id} className="card card-hover p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                  {s.sourceType === "website" || s.sourceType === "web" ? <Globe size={18} /> : <Database size={18} />}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">{s.name}</span>
                    <Badge tone={s.enabled ? "emerald" : "slate"}>{s.enabled ? "enabled" : "disabled"}</Badge>
                    <Badge tone={toneForStatus(s.health)}>{s.health}</Badge>
                  </div>
                  <div className="mt-1 text-xs capitalize text-slate-500">
                    {s.sourceType} · licence {s.licenceStatus} · robots {s.robotsTxtStatus}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button onClick={() => openConfig(s)} className="btn-secondary btn-sm">
                  <Settings2 size={13} /> Configure
                </button>
                <button onClick={() => toggle(s.id, !s.enabled)} className="btn-secondary btn-sm">
                  <Power size={13} /> {s.enabled ? "Disable" : "Enable"}
                </button>
              </div>
            </div>

            {s.sourceUrl && (
              <a
                href={s.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex items-center gap-1.5 truncate text-xs text-emerald-700 hover:underline dark:text-emerald-400"
              >
                <ExternalLink size={12} className="shrink-0" />
                <span className="truncate">{s.sourceUrl}</span>
              </a>
            )}
            {s.notes && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{s.notes}</p>}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t divider pt-3 text-xs text-slate-400">
              <span>Rate {s.rateLimitPerMinute}/min</span>
              <span>Interval {s.minIntervalMs}ms</span>
              {s.apiConfig?.apiKey && <span className="text-emerald-600 dark:text-emerald-400">API key stored</span>}
            </div>
          </div>
        ))}
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setAdding(false)} />
          <div className="animate-fade-up relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-ink-900">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Add website link</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Give a public directory or listing page link. Jobs that use this source will scrape business listings from it.
                </p>
              </div>
              <button className="btn-icon -mr-1 -mt-1" onClick={() => setAdding(false)}>
                <X size={17} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Name</label>
                <input
                  className="input"
                  placeholder="e.g. NGContacts Agric Business"
                  value={linkForm.name}
                  onChange={(e) => setLinkForm({ ...linkForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Link to scrape</label>
                <input
                  className="input"
                  placeholder="https://www.ngcontacts.com/directory/agric-business/"
                  value={linkForm.sourceUrl}
                  onChange={(e) => setLinkForm({ ...linkForm, sourceUrl: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Notes (optional)</label>
                <textarea
                  className="input"
                  rows={2}
                  value={linkForm.notes}
                  onChange={(e) => setLinkForm({ ...linkForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setAdding(false)} className="btn-secondary">
                Cancel
              </button>
              <button onClick={saveLinkSource} disabled={addingSaving} className="btn-primary">
                {addingSaving && <Spinner />}
                {addingSaving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setEditing(null)} />
          <div className="animate-fade-up scroll-thin relative max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-ink-900">
            <div className="mb-4 flex items-start justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Configure {editing.name}</h2>
              <button className="btn-icon -mr-1 -mt-1" onClick={() => setEditing(null)}>
                <X size={17} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Name</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="label">Source URL</label>
                <input className="input" value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Rate limit / min</label>
                  <input
                    type="number"
                    className="input"
                    value={form.rateLimitPerMinute}
                    onChange={(e) => setForm({ ...form, rateLimitPerMinute: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="label">Min interval (ms)</label>
                  <input
                    type="number"
                    className="input"
                    value={form.minIntervalMs}
                    onChange={(e) => setForm({ ...form, minIntervalMs: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <label className="label">API key (stored on server, optional)</label>
                <input
                  type="password"
                  className="input"
                  placeholder={editing.apiConfig?.apiKey ? "Stored on server — enter to replace" : "Enter API key"}
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea className="input" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                  checked={form.enabled}
                  onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                />
                Enabled
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="btn-secondary">
                Cancel
              </button>
              <button onClick={save} disabled={saving} className="btn-primary">
                {saving && <Spinner />}
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
