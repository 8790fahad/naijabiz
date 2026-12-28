import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Building2, ExternalLink, Globe, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import api from "../api/client";
import { Badge, Spinner, toneForStatus } from "../components/ui";

function Field({ icon: Icon, label, children }: { icon?: React.ComponentType<{ size?: number | string; className?: string }>; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
      {Icon && <Icon size={15} className="mt-0.5 shrink-0 text-slate-400" />}
      <div className="min-w-0">
        <div className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</div>
        <div className="break-words text-sm text-slate-800 dark:text-slate-100">{children}</div>
      </div>
    </div>
  );
}

export default function BusinessProfile() {
  const { id } = useParams();
  const [row, setRow] = useState<Record<string, unknown> | null>(null);
  const [status, setStatus] = useState("pending_review");
  const [evidence, setEvidence] = useState("");
  const [rcNumber, setRcNumber] = useState("");
  const [classification, setClassification] = useState("");
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cacNote, setCacNote] = useState("");

  async function load() {
    const { data } = await api.get(`/api/businesses/${id}`);
    setRow(data);
  }
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    setSaving(true);
    try {
      await api.post(`/api/verification/${id}`, { status, evidence });
      toast.success("Verification recorded");
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Failed");
    } finally {
      setSaving(false);
    }
  }

  if (!row) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-72 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }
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
    <div className="space-y-5">
      <Link to="/directory" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
        <ArrowLeft size={15} /> Back to directory
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-lg font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            {r.name?.[0]?.toUpperCase() || "B"}
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{r.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              {r.tradingName || r.description || "No description collected."}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge tone={toneForStatus(r.verificationStatus)}>{r.verificationStatus.replaceAll("_", " ")}</Badge>
              <Badge tone={r.completenessScore >= 70 ? "emerald" : r.completenessScore >= 40 ? "amber" : "red"}>
                {r.completenessScore}% complete
              </Badge>
              {r.BusinessSource?.name && <Badge tone="slate">{r.BusinessSource.name}</Badge>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card-pad space-y-1 lg:col-span-3">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <Building2 size={15} className="text-slate-400" /> Business details
          </h2>
          <div className="divide-y divider">
            <Field icon={MapPin} label="Address">
              {[r.address, r.LocalGovernmentArea?.name, r.NigerianState?.name].filter(Boolean).join(", ") || "—"}
            </Field>
            <Field icon={Phone} label="Phone">
              {r.phone || "—"}
            </Field>
            <Field icon={Mail} label="Email">
              {r.email || "—"}
            </Field>
            <Field icon={Globe} label="Website">
              {r.website ? (
                <a href={r.website} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline dark:text-emerald-400">
                  {r.website}
                </a>
              ) : (
                "—"
              )}
            </Field>
            <Field icon={ShieldCheck} label="CAC number">
              {r.cacNumber || "—"}
            </Field>
            <Field icon={ExternalLink} label="Source">
              {r.BusinessSource?.name || "—"}
              {r.sourceUrl && (
                <>
                  {" · "}
                  <a className="text-emerald-700 hover:underline dark:text-emerald-400" href={r.sourceUrl} target="_blank" rel="noreferrer">
                    Open source page
                  </a>
                </>
              )}
            </Field>
          </div>

          {(r.BusinessContacts?.length || r.BusinessSocialLinks?.length) && (
            <div className="mt-4 border-t divider pt-4">
              {r.BusinessContacts && r.BusinessContacts.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {r.BusinessContacts.map((c, i) => (
                    <Badge key={i} tone="slate">
                      {c.type}: {c.value}
                    </Badge>
                  ))}
                </div>
              )}
              {r.BusinessSocialLinks && r.BusinessSocialLinks.length > 0 && (
                <div className="flex flex-wrap gap-2 text-xs">
                  {r.BusinessSocialLinks.map((s, i) => (
                    <a key={i} href={s.url} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline dark:text-emerald-400">
                      {s.network}
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card-pad lg:col-span-2">
          <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <ShieldCheck size={15} className="text-slate-400" /> Check with CAC
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Looks this record up on the CAC public search. An active registry match is saved as official verification.
          </p>
          <div className="space-y-2.5">
            <input className="input" placeholder={r.cacNumber || "CAC / RC number"} value={rcNumber} onChange={(e) => setRcNumber(e.target.value)} />
            <select className="input" value={classification} onChange={(e) => setClassification(e.target.value)}>
              <option value="">Any company type</option>
              <option value="2">Limited liability</option>
              <option value="1">Enterprise</option>
              <option value="3">Incorporated trustees</option>
              <option value="4">Limited partnership</option>
              <option value="5">Limited liability partnership</option>
            </select>
            <button onClick={checkCac} disabled={checking} className="btn-primary w-full">
              {checking && <Spinner />}
              {checking ? "Checking CAC…" : "Check with CAC"}
            </button>
          </div>
          {cacNote && (
            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">{cacNote}</div>
          )}

          <div className="my-5 border-t divider" />

          <h2 className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">Update verification</h2>
          <div className="space-y-2.5">
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="pending_review">Pending review</option>
              <option value="website_verified">Website verified</option>
              <option value="phone_verified">Phone verified</option>
              <option value="email_verified">Email verified</option>
              <option value="officially_verified">Officially verified</option>
              <option value="unverified">Unverified</option>
            </select>
            <textarea className="input" rows={3} placeholder="Evidence (required for official verification)" value={evidence} onChange={(e) => setEvidence(e.target.value)} />
            <button onClick={verify} disabled={saving} className="btn-secondary w-full">
              {saving && <Spinner />}
              Save verification
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
