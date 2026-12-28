import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Download, FileCode2, FileSpreadsheet, FileText, Plus } from "lucide-react";
import api from "../api/client";
import { Badge, EmptyState, PageHeader, toneForStatus } from "../components/ui";

type ExportJob = { id: string; format: string; status: string; rowCount: number; createdAt?: string };

function FormatIcon({ format }: { format: string }) {
  const f = format.toLowerCase();
  if (f === "xlsx") return <FileSpreadsheet size={17} />;
  if (f === "csv") return <FileText size={17} />;
  return <FileCode2 size={17} />;
}

export default function Exports() {
  const [jobs, setJobs] = useState<ExportJob[]>([]);
  const [format, setFormat] = useState("xlsx");
  const [stateCode, setStateCode] = useState("");

  async function load() {
    const { data } = await api.get("/api/exports");
    setJobs(data);
  }
  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  async function create() {
    try {
      await api.post("/api/exports", { format, filters: stateCode ? { stateCode: stateCode.trim().toUpperCase() } : {} });
      toast.success("Export queued");
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Could not queue export");
    }
  }

  async function download(j: ExportJob) {
    const res = await api.get(`/api/exports/${j.id}/download`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `naijabiz-${j.id}.${j.format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Download}
        title="Exports"
        subtitle="Queue CSV, Excel or JSON exports of directory records and download them when ready."
      />

      <div className="card-pad">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">Format</label>
            <select value={format} onChange={(e) => setFormat(e.target.value)} className="input">
              <option value="xlsx">Excel (.xlsx)</option>
              <option value="csv">CSV (.csv)</option>
              <option value="json">JSON (.json)</option>
            </select>
          </div>
          <div>
            <label className="label">State code (optional)</label>
            <input
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              placeholder="e.g. LA"
              maxLength={2}
              className="input uppercase"
            />
          </div>
          <div className="flex items-end">
            <button onClick={create} className="btn-primary w-full">
              <Plus size={15} /> Queue export
            </button>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        {jobs.length === 0 && (
          <EmptyState icon={Download} title="No exports yet" text="Queue an export above and it will show up here." />
        )}
        {jobs.map((j) => (
          <div key={j.id} className="flex items-center justify-between gap-3 border-b divider px-5 py-3.5 text-sm last:border-0">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                <FormatIcon format={j.format} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 font-medium">
                  {j.format.toUpperCase()}
                  <Badge tone={toneForStatus(j.status)}>{j.status}</Badge>
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {j.rowCount ?? 0} rows{j.createdAt ? ` · ${new Date(j.createdAt).toLocaleString()}` : ""}
                </div>
              </div>
            </div>
            {j.status === "completed" && (
              <button onClick={() => download(j)} className="btn-secondary btn-sm">
                <Download size={13} /> Download
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
