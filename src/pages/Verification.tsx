import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ChevronRight, ShieldCheck } from "lucide-react";
import api from "../api/client";
import { Badge, EmptyState, PageHeader, toneForStatus } from "../components/ui";

export default function Verification() {
  const [rows, setRows] = useState<Array<{ id: string; name: string; verificationStatus: string; completenessScore: number }>>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api
      .get("/api/businesses", { params: { verificationStatus: "unverified", pageSize: 50 } })
      .then((r) => setRows(r.data.rows))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        icon={ShieldCheck}
        title="Verification queue"
        subtitle="Directory appearance alone is never treated as official verification. Open a record to check it with CAC."
      />
      <div className="card overflow-hidden">
        {loading && <div className="p-5 text-sm text-slate-500">Loading…</div>}
        {!loading && rows.length === 0 && (
          <EmptyState icon={ShieldCheck} title="All caught up" text="No unverified records." />
        )}
        {rows.map((r) => (
          <Link
            key={r.id}
            to={`/directory/${r.id}`}
            className="group flex items-center justify-between gap-3 border-b divider px-5 py-3.5 text-sm transition last:border-0 hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
          >
            <span className="truncate font-medium text-slate-800 group-hover:text-emerald-700 dark:text-slate-100 dark:group-hover:text-emerald-400">
              {r.name}
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <Badge tone={toneForStatus(r.verificationStatus)}>{r.verificationStatus.replaceAll("_", " ")}</Badge>
              <span className="text-xs tabular-nums text-slate-500">{r.completenessScore}%</span>
              <ChevronRight size={15} className="text-slate-400" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
