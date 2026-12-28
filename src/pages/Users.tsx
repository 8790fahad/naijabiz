import { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { UserPlus, Users as UsersIcon } from "lucide-react";
import api from "../api/client";
import { Badge, EmptyState, PageHeader, toneForStatus } from "../components/ui";

export default function Users() {
  const [users, setUsers] = useState<Array<{ id: string; email: string; firstName: string; lastName: string; status: string; Role?: { name: string } }>>([]);
  const [roles, setRoles] = useState<Array<{ id: number; name: string }>>([]);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", roleId: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const [u, r] = await Promise.all([api.get("/api/users"), api.get("/api/users/roles")]);
      setUsers(u.data);
      setRoles(r.data);
    } catch {
      toast.error("You need the users.manage permission");
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/api/users", { ...form, roleId: Number(form.roleId) });
      toast.success("User created");
      setForm({ firstName: "", lastName: "", email: "", password: "", roleId: "" });
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || "Could not create user");
    } finally {
      setSaving(false);
    }
  }

  const initials = (u: { firstName: string; lastName: string }) =>
    `${u.firstName?.[0] || ""}${u.lastName?.[0] || ""}`.toUpperCase() || "U";

  return (
    <div>
      <PageHeader icon={UsersIcon} title="Users" subtitle="Manage who can access the platform and their roles." />
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="card overflow-hidden lg:col-span-3">
          {users.length === 0 && <EmptyState icon={UsersIcon} title="No users" text="Invite a user using the form." />}
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-3 border-b divider px-5 py-3.5 text-sm last:border-0">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {initials(u)}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-800 dark:text-slate-100">
                    {u.firstName} {u.lastName}
                  </div>
                  <div className="truncate text-xs text-slate-500">{u.email}</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {u.Role?.name && <Badge tone="violet">{u.Role.name}</Badge>}
                <Badge tone={toneForStatus(u.status)}>{u.status}</Badge>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={create} className="card-pad h-fit space-y-4 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Invite user</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">First name</label>
              <input required className="input" placeholder="Ada" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            </div>
            <div>
              <label className="label">Last name</label>
              <input required className="input" placeholder="Okafor" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <input required type="email" className="input" placeholder="ada@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Password</label>
            <input required type="password" className="input" placeholder="Temporary password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <label className="label">Role</label>
            <select required className="input" value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })}>
              <option value="">Select role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <button disabled={saving} className="btn-primary w-full">
            <UserPlus size={15} /> {saving ? "Creating…" : "Create user"}
          </button>
        </form>
      </div>
    </div>
  );
}
