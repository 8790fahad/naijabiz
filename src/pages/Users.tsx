import { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/client";

export default function Users() {
  const [users, setUsers] = useState<Array<{ id: string; email: string; firstName: string; lastName: string; status: string; Role?: { name: string } }>>([]);
  const [roles, setRoles] = useState<Array<{ id: number; name: string }>>([]);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", roleId: "" });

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
    await api.post("/api/users", { ...form, roleId: Number(form.roleId) });
    toast.success("User created");
    load();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h1 className="mb-3 text-2xl font-semibold">Users</h1>
        <div className="rounded-xl border bg-white dark:border-slate-800 dark:bg-ink-900">
          {users.map((u) => (
            <div key={u.id} className="border-b px-4 py-3 text-sm last:border-0 dark:border-slate-800">
              {u.firstName} {u.lastName} · {u.email} · {u.Role?.name} · {u.status}
            </div>
          ))}
        </div>
      </div>
      <form onSubmit={create} className="space-y-2 rounded-xl border bg-white p-4 dark:border-slate-800 dark:bg-ink-900">
        <h2 className="font-semibold">Invite user</h2>
        {["firstName", "lastName", "email", "password"].map((k) => (
          <input key={k} required className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder={k} value={(form as Record<string, string>)[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
        ))}
        <select required className="w-full rounded border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })}>
          <option value="">Role</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        <button className="rounded bg-emerald-600 px-3 py-2 text-sm text-white">Create</button>
      </form>
    </div>
  );
}
