import { useEffect, useState } from "react";
import { ScrollText } from "lucide-react";
import api from "../api/client";
import { EmptyState, PageHeader } from "../components/ui";

export default function Audit() {
  const [rows, setRows] = useState<Array<{ id: number; action: string; entityType?: string; createdAt: string; User?: { email: string } }>>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api
      .get("/api/audit-logs")
      .then((r) => setRows(r.data.rows))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);
  return (
    <div>
      <PageHeader icon={ScrollText} title="Audit logs" subtitle="A record of actions taken in the platform." />
      <div className="card overflow-hidden">
        {loading && <div className="p-5 text-sm text-slate-500">Loading…</div>}
        {!loading && rows.length === 0 && (
          <EmptyState icon={ScrollText} title="No audit events" text="Events will appear here, or you lack the audit.read permission." />
        )}
        {rows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-b divider px-5 py-3 text-sm last:border-0">
            <span className="font-medium text-slate-800 dark:text-slate-100">{r.action}</span>
            <span className="text-xs text-slate-500">
              {[r.entityType, r.User?.email, new Date(r.createdAt).toLocaleString()].filter(Boolean).join(" · ")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
