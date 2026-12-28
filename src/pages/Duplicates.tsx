import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ArrowRight, Check, GitMerge, X } from "lucide-react";
import api from "../api/client";
import { Badge, EmptyState, PageHeader } from "../components/ui";

type Dup = {
  id: string;
  score: number;
  reasons: string[] | string;
  business: { id: string; name: string; completenessScore: number };
  match: { id: string; name: string; completenessScore: number };
};

export default function Duplicates() {
  const [rows, setRows] = useState<Dup[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const { data } = await api.get("/api/duplicates");
      setRows(Array.isArray(data) ? data : []);
    } catch {
      // error toast is shown by the API client
    } finally {
      setLoading(false);
    }
  }

  function reasonsOf(r: Dup): string[] {
    const raw = r.reasons as unknown;
    if (Array.isArray(raw)) return raw as string[];
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }
  useEffect(() => {
    load();
  }, []);

  async function merge(id: string) {
    if (!confirm("Merge these records? The more complete record is kept.")) return;
    await api.post(`/api/duplicates/${id}/merge`);
    toast.success("Merged");
    load();
  }
  async function dismiss(id: string) {
    await api.post(`/api/duplicates/${id}/dismiss`);
    load();
  }

  return (
    <div>
      <PageHeader
        icon={GitMerge}
        title="Duplicate review"
        subtitle="Uncertain matches are never merged automatically. Review each pair before you act."
      />
      {loading && <div className="card p-5 text-sm text-slate-500">Loading…</div>}
      {!loading && rows.length === 0 && (
        <div className="card">
          <EmptyState icon={GitMerge} title="No pending candidates" text="New duplicate candidates will show up here." />
        </div>
      )}
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.id} className="card-pad">
            <div className="grid items-center gap-3 text-sm md:grid-cols-[1fr_auto_1fr]">
              <div className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
                <div className="font-medium text-slate-900 dark:text-slate-100">{r.business?.name ?? "Unknown business"}</div>
                <div className="mt-1 text-xs text-slate-500">Completeness {r.business?.completenessScore ?? 0}%</div>
              </div>
              <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                <ArrowRight size={16} className="hidden md:block" />
                <Badge tone={r.score >= 90 ? "emerald" : r.score >= 70 ? "amber" : "slate"}>Match {r.score}%</Badge>
              </div>
              <div className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
                <div className="font-medium text-slate-900 dark:text-slate-100">{r.match?.name ?? "Unknown business"}</div>
                <div className="mt-1 text-xs text-slate-500">Completeness {r.match?.completenessScore ?? 0}%</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {reasonsOf(r).map((reason, i) => (
                  <Badge key={i} tone="slate">
                    {reason}
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => dismiss(r.id)} className="btn-secondary btn-sm">
                  <X size={13} /> Not a duplicate
                </button>
                <button onClick={() => merge(r.id)} className="btn-primary btn-sm">
                  <Check size={13} /> Merge
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
