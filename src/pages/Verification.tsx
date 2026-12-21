import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../api/client";

export default function Verification() {
  const [rows, setRows] = useState<Array<{ id: string; name: string; verificationStatus: string; completenessScore: number }>>([]);
  useEffect(() => {
    api.get("/api/businesses", { params: { verificationStatus: "unverified", pageSize: 50 } }).then((r) => setRows(r.data.rows));
  }, []);
  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Verification queue</h1>
      <p className="mb-4 text-sm text-slate-500">Directory appearance alone is never treated as official verification.</p>
      <div className="rounded-xl border bg-white dark:border-slate-800 dark:bg-ink-900">
        {rows.length === 0 && <p className="p-6 text-slate-500">No unverified records.</p>}
        {rows.map((r) => (
          <Link key={r.id} to={`/directory/${r.id}`} className="flex justify-between border-b px-4 py-3 text-sm last:border-0 dark:border-slate-800">
            <span>{r.name}</span>
            <span className="text-slate-500">{r.verificationStatus} · {r.completenessScore}%</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
