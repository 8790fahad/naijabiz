import { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FolderTree, Plus, Trash2 } from "lucide-react";
import api from "../api/client";
import { EmptyState, PageHeader } from "../components/ui";

export default function Categories() {
  const [rows, setRows] = useState<Array<{ id: number; name: string; slug: string; Industry?: { name: string } }>>([]);
  const [industries, setIndustries] = useState<Array<{ id: number; name: string }>>([]);
  const [form, setForm] = useState({ name: "", slug: "", industryId: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    const [c, i] = await Promise.all([api.get("/api/categories"), api.get("/api/industries")]);
    setRows(c.data);
    setIndustries(i.data);
  }
  useEffect(() => {
    load();
  }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/api/categories", { ...form, industryId: form.industryId ? Number(form.industryId) : undefined });
      toast.success("Category added");
      setForm({ name: "", slug: "", industryId: "" });
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Could not add category");
    } finally {
      setSaving(false);
    }
  }
  async function remove(id: number) {
    if (!confirm("Delete this category?")) return;
    try {
      await api.delete(`/api/categories/${id}`);
      toast.success("Category deleted");
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Could not delete category");
    }
  }

  return (
    <div>
      <PageHeader icon={FolderTree} title="Categories" subtitle="Manage the business categories used to filter collection jobs." />
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="card overflow-hidden lg:col-span-3">
          {rows.length === 0 && <EmptyState icon={FolderTree} title="No categories yet" text="Add your first category using the form." />}
          {rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 border-b divider px-5 py-3 text-sm last:border-0">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <FolderTree size={14} />
                </span>
                <div>
                  <div className="font-medium text-slate-800 dark:text-slate-100">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.Industry?.name || "No industry"}</div>
                </div>
              </div>
              <button onClick={() => remove(r.id)} className="btn-icon h-8 w-8 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={create} className="card-pad h-fit space-y-4 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Add category</h2>
          <div>
            <label className="label">Name</label>
            <input
              required
              className="input"
              placeholder="e.g. Stockbrokers"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
            />
          </div>
          <div>
            <label className="label">Slug</label>
            <input className="input" placeholder="stockbrokers" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </div>
          <div>
            <label className="label">Industry</label>
            <select className="input" value={form.industryId} onChange={(e) => setForm({ ...form, industryId: e.target.value })}>
              <option value="">Select industry</option>
              {industries.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </div>
          <button disabled={saving} className="btn-primary w-full">
            <Plus size={15} /> {saving ? "Saving…" : "Save category"}
          </button>
        </form>
      </div>
    </div>
  );
}
