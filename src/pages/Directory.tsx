import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/client";

type Row = {
  id: string;
  name: string;
  city?: string;
  phone?: string;
  email?: string;
  website?: string;
  completenessScore: number;
  verificationStatus: string;
  stateCode?: string;
  NigerianState?: { name: string };
  BusinessCategory?: { name: string };
};

export default function Directory() {
  const [q, setQ] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [states, setStates] = useState<Array<{ code: string; name: string; id: number }>>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [minCompleteness, setMinCompleteness] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("");

  async function load(p = page) {
    const { data } = await api.get("/api/businesses", {
      params: { q, stateCode, page: p, pageSize: 25, minCompleteness, verificationStatus },
    });
    setRows(data.rows);
    setCount(data.count);
    setPage(data.page);
  }

  useEffect(() => {
    api.get("/api/locations/states").then((r) => setStates(r.data));
    load(1);
  }, []);

  async function exportSelected(format: string) {
    const filters = selected.length ? { ids: selected } : { stateCode: stateCode || undefined };
    await api.post("/api/exports", { format, filters });
    toast.success("Export queued — see Exports");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Business directory</h1>
        <div className="flex gap-2">
          <button onClick={() => exportSelected("csv")} className="rounded-lg border px-3 py-1.5 text-sm dark:border-slate-700">
            Export CSV
          </button>
          <button onClick={() => exportSelected("xlsx")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm text-white">
            Export Excel
          </button>
        </div>
      </div>
      <div className="grid gap-2 md:grid-cols-4">
        <input className="rounded-lg border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder="Search name, phone, location" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="rounded-lg border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={stateCode} onChange={(e) => setStateCode(e.target.value)}>
          <option value="">All states</option>
          {states.map((s) => (
            <option key={s.code} value={s.code}>{s.name}</option>
          ))}
        </select>
        <select className="rounded-lg border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={verificationStatus} onChange={(e) => setVerificationStatus(e.target.value)}>
          <option value="">Any verification</option>
          <option value="unverified">Unverified</option>
          <option value="pending_review">Pending review</option>
          <option value="website_verified">Website verified</option>
          <option value="phone_verified">Phone verified</option>
          <option value="email_verified">Email verified</option>
          <option value="officially_verified">Officially verified</option>
        </select>
        <div className="flex gap-2">
          <input className="w-full rounded-lg border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder="Min completeness" value={minCompleteness} onChange={(e) => setMinCompleteness(e.target.value)} />
          <button onClick={() => load(1)} className="rounded-lg bg-slate-900 px-3 text-sm text-white dark:bg-emerald-700">Filter</button>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-ink-900">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800">
            <tr>
              <th className="p-3"><input type="checkbox" onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])} /></th>
              <th className="p-3">Business</th>
              <th className="p-3">Location</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Score</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-slate-500">No businesses stored yet. Run nationwide extraction from the dashboard.</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="p-3">
                  <input type="checkbox" checked={selected.includes(r.id)} onChange={(e) => setSelected((s) => e.target.checked ? [...s, r.id] : s.filter((id) => id !== r.id))} />
                </td>
                <td className="p-3">
                  <Link to={`/directory/${r.id}`} className="font-medium text-emerald-700 hover:underline">{r.name}</Link>
                  <div className="text-xs text-slate-500">{r.BusinessCategory?.name}</div>
                </td>
                <td className="p-3">{r.city || "—"} {r.NigerianState?.name || r.stateCode}</td>
                <td className="p-3 text-xs">{r.phone || r.email || r.website || "—"}</td>
                <td className="p-3">{r.completenessScore}%</td>
                <td className="p-3 text-xs uppercase">{r.verificationStatus.replaceAll("_", " ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>{count} records</span>
        <div className="flex gap-2">
          <button disabled={page <= 1} onClick={() => load(page - 1)} className="rounded border px-2 py-1 dark:border-slate-700">Prev</button>
          <button onClick={() => load(page + 1)} className="rounded border px-2 py-1 dark:border-slate-700">Next</button>
        </div>
      </div>
    </div>
  );
}
