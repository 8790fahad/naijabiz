import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/client";

export default function BusinessProfile() {
  const { id } = useParams();
  const [row, setRow] = useState<Record<string, unknown> | null>(null);
  const [status, setStatus] = useState("pending_review");
  const [evidence, setEvidence] = useState("");
  const [rcNumber, setRcNumber] = useState("");
  const [classification, setClassification] = useState("");
  const [checking, setChecking] = useState(false);
  const [cacNote, setCacNote] = useState("");

  async function load() {
    const { data } = await api.get(`/api/businesses/${id}`);
    setRow(data);
  }
  useEffect(() => {
    load();
  }, [id]);

  async function checkCac() {
    setChecking(true);
    setCacNote("");
    try {
      const { data } = await api.post(`/api/verification/${id}/cac`, {
        rcNumber: rcNumber.trim() || undefined,
        classification: classification || undefined,
      });
      const company = data.company as { name?: string; rcNumber?: string; registryStatus?: string } | null;
      setCacNote(
        company
          ? `${data.message} ${company.name} · RC ${company.rcNumber} · ${company.registryStatus || "status unknown"}`
          : data.message || "CAC has no matching company.",
      );
      if (company?.rcNumber) setRcNumber(company.rcNumber);
      toast.success(data.verified ? "CAC match recorded" : "CAC check recorded");
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "CAC check failed");
    } finally {
      setChecking(false);
    }
  }

  async function verify() {
    try {
      await api.post(`/api/verification/${id}`, { status, evidence });
      toast.success("Verification recorded");
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Failed");
    }
  }

  if (!row) return <div className="h-40 animate-pulse rounded-xl bg-slate-200" />;
  const r = row as {
    name: string;
    tradingName?: string;
    description?: string;
    address?: string;
    phone?: string;
    email?: string;
    website?: string;
    sourceUrl?: string;
    completenessScore: number;
    verificationStatus: string;
    cacNumber?: string;
    latitude?: number;
    longitude?: number;
    NigerianState?: { name: string };
    LocalGovernmentArea?: { name: string };
    BusinessSource?: { name: string };
    BusinessContacts?: Array<{ type: string; value: string }>;
    BusinessSocialLinks?: Array<{ network: string; url: string }>;
    BusinessFieldProvenances?: Array<{ fieldName: string; sourceUrl: string }>;
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{r.name}</h1>
      <p className="text-slate-500">{r.tradingName || r.description || "No description collected."}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 text-sm dark:border-slate-800 dark:bg-ink-900">
          <div>Address: {r.address || "—"}</div>
          <div>State: {r.NigerianState?.name || "—"}</div>
          <div>LGA: {r.LocalGovernmentArea?.name || "—"}</div>
          <div>Phone: {r.phone || "—"}</div>
          <div>Email: {r.email || "—"}</div>
          <div>Website: {r.website || "—"}</div>
          <div>Source: {r.BusinessSource?.name} · <a className="text-emerald-700" href={r.sourceUrl} target="_blank" rel="noreferrer">source URL</a></div>
          <div>Completeness: {r.completenessScore}%</div>
          <div>CAC number: {r.cacNumber || "—"}</div>
          <div>Verification: {r.verificationStatus}</div>
        </div>
        <div className="rounded-xl border bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
          <h2 className="mb-2 text-sm font-semibold">Check with CAC</h2>
          <p className="mb-2 text-xs text-slate-500">Looks this record up on the CAC public search. An active registry match is saved as official verification.</p>
          <input className="mb-2 w-full rounded border px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder={r.cacNumber || "CAC / RC number"} value={rcNumber} onChange={(e) => setRcNumber(e.target.value)} />
          <select className="mb-2 w-full rounded border px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" value={classification} onChange={(e) => setClassification(e.target.value)}>
            <option value="">Any company type</option>
            <option value="2">Limited liability</option>
            <option value="1">Enterprise</option>
            <option value="3">Incorporated trustees</option>
            <option value="4">Limited partnership</option>
            <option value="5">Limited liability partnership</option>
          </select>
          <button onClick={checkCac} disabled={checking} className="mb-3 rounded bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900">
            {checking ? "Checking CAC…" : "Check with CAC"}
          </button>
          {cacNote && <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">{cacNote}</p>}
          <h2 className="mb-2 text-sm font-semibold">Update verification</h2>
          <select className="mb-2 w-full rounded border px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="pending_review">Pending review</option>
            <option value="website_verified">Website verified</option>
            <option value="phone_verified">Phone verified</option>
            <option value="email_verified">Email verified</option>
            <option value="officially_verified">Officially verified</option>
            <option value="unverified">Unverified</option>
          </select>
          <textarea className="mb-2 w-full rounded border px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder="Evidence (required for official verification)" value={evidence} onChange={(e) => setEvidence(e.target.value)} />
          <button onClick={verify} className="rounded bg-emerald-600 px-3 py-1.5 text-sm text-white">Save verification</button>
        </div>
      </div>
    </div>
  );
}
