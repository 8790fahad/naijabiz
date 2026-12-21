import { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/client";

export default function Categories() {
  const [rows, setRows] = useState<Array<{ id: number; name: string; slug: string; Industry?: { name: string } }>>([]);
  const [industries, setIndustries] = useState<Array<{ id: number; name: string }>>([]);
  const [form, setForm] = useState({ name: "", slug: "", industryId: "" });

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
    await api.post("/api/categories", { ...form, industryId: form.industryId ? Number(form.industryId) : undefined });
    toast.success("Category added");
    setForm({ name: "", slug: "", industryId: "" });
    load();
  }
  async function remove(id: number) {
    if (!confirm("Delete this category?")) return;
    await api.delete(`/api/categories/${id}`);
    load();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h1 className="mb-3 text-2xl font-semibold">Categories</h1>
        <div className="rounded-xl border bg-white dark:border-slate-800 dark:bg-ink-900">
          {rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between border-b px-4 py-2 text-sm last:border-0 dark:border-slate-800">
              <span>{r.name} <span className="text-slate-500">({r.Industry?.name})</span></span>
              <button onClick={() => remove(r.id)} className="text-red-600">Delete</button>
            </div>
          ))}
        </div>
      </div>
      <form onSubmit={create} className="space-y-2 rounded-xl border bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
        <h2 className="font-semibold">Add category</h2>
        <input className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })} />
        <input className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
        <select className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={form.industryId} onChange={(e) => setForm({ ...form, industryId: e.target.value })}>
          <option value="">Industry</option>
          {industries.map((i) => (
            <option key={i.id} value={i.id}>{i.name}</option>
          ))}
        </select>
        <button className="rounded bg-emerald-600 px-3 py-2 text-sm text-white">Save</button>
      </form>
    </div>
  );
}
