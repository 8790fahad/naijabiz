import { useEffect, useState } from "react";
import api from "../api/client";

export default function Audit() {
  const [rows, setRows] = useState<Array<{ id: number; action: string; entityType?: string; createdAt: string; User?: { email: string } }>>([]);
  useEffect(() => {
    api.get("/api/audit-logs").then((r) => setRows(r.data.rows)).catch(() => setRows([]));
  }, []);
  return (
    <div>
      <h1 className="mb-3 text-2xl font-semibold">Audit logs</h1>
      <div className="rounded-xl border bg-white dark:border-slate-800 dark:bg-ink-900">
        {rows.length === 0 && <p className="p-6 text-slate-500">No audit events, or you lack audit.read permission.</p>}
        {rows.map((r) => (
          <div key={r.id} className="border-b px-4 py-2 text-sm last:border-0 dark:border-slate-800">
            {r.action} · {r.entityType} · {r.User?.email} · {new Date(r.createdAt).toLocaleString()}
          </div>
        ))}
      </div>
    </div>
  );
}
