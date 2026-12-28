import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Building2, Download, FileSpreadsheet, Filter, Search } from "lucide-react";
import api from "../api/client";
import { Badge, EmptyState, PageHeader, toneForStatus } from "../components/ui";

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

const PAGE_SIZE = 25;

export default function Directory() {
  const [searchParams] = useSearchParams();
  const urlQ = searchParams.get("q") || "";
  const [q, setQ] = useState(urlQ);
  const [stateCode, setStateCode] = useState("");
  const [states, setStates] = useState<Array<{ code: string; name: string; id: number }>>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [minCompleteness, setMinCompleteness] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(p = page, qOverride?: string) {
    setLoading(true);
    try {
      const { data } = await api.get("/api/businesses", {
        params: {
          q: qOverride ?? q,
          stateCode,
          page: p,
          pageSize: PAGE_SIZE,
          minCompleteness,
          verificationStatus,
        },
      });
      setRows(data.rows);
      setCount(data.count);
      setPage(data.page || p);
      setSelected([]);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Could not load businesses");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    api.get("/api/locations/states").then((r) => setStates(r.data));
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (urlQ !== q) {
      setQ(urlQ);
      load(1, urlQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQ]);

  async function exportSelected(format: string) {
    const filters = selected.length ? { ids: selected } : { stateCode: stateCode || undefined };
    try {
      await api.post("/api/exports", { format, filters });
      toast.success("Export queued — see Exports");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Could not queue export");
    }
  }

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const allChecked = rows.length > 0 && selected.length === rows.length;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Building2}
        title="Business directory"
        subtitle="Search, filter and export collected business records."
        actions={
          <>
            <button onClick={() => exportSelected("csv")} className="btn-secondary">
              <Download size={14} /> Export CSV
            </button>
            <button onClick={() => exportSelected("xlsx")} className="btn-primary">
              <FileSpreadsheet size={14} /> Export Excel
            </button>
          </>
        }
      />

      <div className="card-pad">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search name, phone, location"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") load(1);
              }}
            />
          </div>
          <select className="input" value={stateCode} onChange={(e) => setStateCode(e.target.value)}>
            <option value="">All states</option>
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
          <select className="input" value={verificationStatus} onChange={(e) => setVerificationStatus(e.target.value)}>
            <option value="">Any verification</option>
            <option value="unverified">Unverified</option>
            <option value="pending_review">Pending review</option>
            <option value="website_verified">Website verified</option>
            <option value="phone_verified">Phone verified</option>
            <option value="email_verified">Email verified</option>
            <option value="officially_verified">Officially verified</option>
          </select>
          <div className="flex gap-2">
            <input
              className="input"
              placeholder="Min completeness %"
              inputMode="numeric"
              value={minCompleteness}
              onChange={(e) => setMinCompleteness(e.target.value.replace(/[^0-9]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") load(1);
              }}
            />
            <button onClick={() => load(1)} className="btn-primary shrink-0">
              <Filter size={14} /> Filter
            </button>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="table-head">
              <tr>
                <th className="w-10 p-3.5">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                    checked={allChecked}
                    onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])}
                  />
                </th>
                <th className="p-3.5">Business</th>
                <th className="p-3.5">Location</th>
                <th className="p-3.5">Contact</th>
                <th className="p-3.5">Completeness</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className={loading ? "opacity-50 transition" : ""}>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={Building2}
                      title="No businesses found"
                      text="Adjust your filters, or run an extraction job from Collection jobs."
                    />
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="border-t divider transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="p-3.5">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                      checked={selected.includes(r.id)}
                      onChange={(e) =>
                        setSelected((s) => (e.target.checked ? [...s, r.id] : s.filter((id) => id !== r.id)))
                      }
                    />
                  </td>
                  <td className="p-3.5">
                    <Link to={`/directory/${r.id}`} className="font-medium text-slate-900 hover:text-emerald-700 hover:underline dark:text-slate-100 dark:hover:text-emerald-400">
                      {r.name}
                    </Link>
                    <div className="mt-0.5 text-xs text-slate-500">{r.BusinessCategory?.name || "Uncategorised"}</div>
                  </td>
                  <td className="p-3.5 text-slate-600 dark:text-slate-300">
                    {[r.city, r.NigerianState?.name || r.stateCode].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="max-w-[220px] truncate p-3.5 text-xs text-slate-500">
                    {r.phone || r.email || r.website || "—"}
                  </td>
                  <td className="p-3.5">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            r.completenessScore >= 70 ? "bg-emerald-500" : r.completenessScore >= 40 ? "bg-amber-500" : "bg-red-400"
                          }`}
                          style={{ width: `${Math.min(100, r.completenessScore || 0)}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums text-slate-500">{r.completenessScore}%</span>
                    </div>
                  </td>
                  <td className="p-3.5">
                    <Badge tone={toneForStatus(r.verificationStatus)}>{r.verificationStatus.replaceAll("_", " ")}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
        <span>
          {count} record{count === 1 ? "" : "s"}
          {selected.length > 0 && ` · ${selected.length} selected`}
        </span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1 || loading} onClick={() => load(page - 1)} className="btn-secondary btn-sm">
            Previous
          </button>
          <span className="px-2 text-xs">
            Page {page} of {totalPages}
          </span>
          <button disabled={page >= totalPages || loading} onClick={() => load(page + 1)} className="btn-secondary btn-sm">
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
