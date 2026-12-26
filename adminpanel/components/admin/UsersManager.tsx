"use client";
import { FormEvent, useEffect, useState } from "react";
import { adminApi } from "@/lib/adminApi";
import { Customer, formatDate, formatPrice, Order, shortId } from "@/lib/api";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/StatusBadge";

type RoleFilter = "" | "user" | "admin";

export default function UsersManager({ currentAdminId, onChanged }: { currentAdminId: string; onChanged?: () => void }) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<RoleFilter>("");
  const [users, setUsers] = useState<Customer[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (query) params.set("search", query);
    if (role) params.set("role", role);
    adminApi<Customer[]>(`/api/users?${params}`)
      .then((d) => {
        if (cancelled) return;
        setUsers(d);
        setError("");
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load users"));
    return () => {
      cancelled = true;
    };
  }, [query, role, reloadKey]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    setQuery(search.trim());
  };

  const totalSpent = users?.reduce((s, u) => s + u.totalSpent, 0) || 0;

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-5">
        <form onSubmit={submitSearch} className="flex gap-2 flex-1 min-w-60">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email or mobile..." className="flex-1 border border-stone-300 rounded-lg px-3 py-2" />
          <button className="bg-indigo-700 text-white px-4 rounded-lg hover:bg-indigo-800">Search</button>
        </form>
        <div className="flex gap-2">
          {(["", "user", "admin"] as const).map((r) => (
            <button
              key={r || "all"}
              onClick={() => setRole(r)}
              className={`text-sm px-3 py-1.5 rounded-full border ${role === r ? "bg-indigo-700 text-white border-indigo-700" : "border-stone-300 hover:border-indigo-700"}`}
            >
              {r === "" ? "All" : r === "user" ? "Customers" : "Admins"}
            </button>
          ))}
        </div>
      </div>

      {notice && <p className="bg-emerald-50 text-emerald-800 rounded-lg px-4 py-2 mb-4">✅ {notice}</p>}
      {error && <p className="bg-rose-50 text-rose-700 rounded-lg px-4 py-3 mb-4">{error}</p>}

      {users === null ? (
        <p className="text-stone-500">Loading users...</p>
      ) : users.length === 0 ? (
        <p className="text-stone-500 bg-stone-50 rounded-xl p-8 text-center">No users found.</p>
      ) : (
        <>
          <p className="text-sm text-stone-500 mb-3">
            {users.length} user(s) · {formatPrice(totalSpent)} paid in total
          </p>
          <div className="space-y-3">
            {users.map((u) => (
              <UserRow
                key={u._id}
                user={u}
                isMe={u._id === currentAdminId}
                open={openId === u._id}
                onToggle={() => setOpenId(openId === u._id ? null : u._id)}
                onUpdated={(updated) => {
                  setUsers((list) => list?.map((x) => (x._id === updated._id ? { ...x, ...updated } : x)) ?? null);
                  flash(`${updated.name} updated`);
                }}
                onDeleted={() => {
                  flash(`${u.name} deleted`);
                  setOpenId(null);
                  setReloadKey((k) => k + 1);
                  onChanged?.();
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

type RowProps = {
  user: Customer;
  isMe: boolean;
  open: boolean;
  onToggle: () => void;
  onUpdated: (u: Customer) => void;
  onDeleted: () => void;
};

function UserRow({ user: u, isMe, open, onToggle, onUpdated, onDeleted }: RowProps) {
  return (
    <div className="border border-stone-200 rounded-xl overflow-hidden">
      <button onClick={onToggle} className="w-full text-left px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-1 hover:bg-stone-50">
        <span className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-800 font-bold flex items-center justify-center">
          {u.name.charAt(0).toUpperCase()}
        </span>
        <span className="flex-1 min-w-48">
          <span className="font-semibold text-stone-800">{u.name}</span>
          {u.role === "admin" && <span className="ml-2 text-[10px] uppercase bg-stone-800 text-white px-2 py-0.5 rounded-full">Admin</span>}
          {isMe && <span className="ml-2 text-xs text-stone-400">(you)</span>}
          <span className="block text-sm text-stone-500">{u.email}</span>
        </span>
        <span className="text-sm text-stone-600 w-28">{u.phone || "—"}</span>
        <span className="text-sm text-stone-600 w-24">{u.orderCount} order(s)</span>
        <span className="text-sm font-semibold w-24">{formatPrice(u.totalSpent)}</span>
        <span className="text-xs text-stone-400 w-36">Joined {formatDate(u.createdAt)}</span>
        <span className="text-stone-400">{open ? "▲" : "▼"}</span>
      </button>
      {open && <UserDetails user={u} isMe={isMe} onUpdated={onUpdated} onDeleted={onDeleted} />}
    </div>
  );
}

function UserDetails({ user, isMe, onUpdated, onDeleted }: { user: Customer; isMe: boolean; onUpdated: (u: Customer) => void; onDeleted: () => void }) {
  const [details, setDetails] = useState<{ user: Customer; orders: Order[] } | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone || "", role: user.role });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi<{ user: Customer; orders: Order[] }>(`/api/users/${user._id}`)
      .then(setDetails)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load user"));
  }, [user._id]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const updated = await adminApi<Customer>(`/api/users/${user._id}`, { method: "PUT", body: JSON.stringify(form) });
      onUpdated({ ...user, ...updated });
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Delete ${user.name}'s account?\n\nThey will not be able to log in. Their ${user.orderCount} order(s) stay in your Orders list.`)) return;
    try {
      await adminApi(`/api/users/${user._id}`, { method: "DELETE" });
      onDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete user");
    }
  };

  const addresses = details?.user.addresses || [];
  const inputClass = "w-full border border-stone-300 rounded-lg px-3 py-2 mt-1 bg-white";

  return (
    <div className="border-t border-stone-200 p-4 bg-stone-50/50 grid md:grid-cols-3 gap-6 text-sm">
      {/* Account info / edit */}
      <div>
        <h4 className="font-semibold text-stone-900 mb-2">Account</h4>
        {editing ? (
          <form onSubmit={save} className="space-y-2">
            <label className="block"><span className="text-stone-600">Name</span>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
            </label>
            <label className="block"><span className="text-stone-600">Email</span>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
            </label>
            <label className="block"><span className="text-stone-600">Mobile</span>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} className={inputClass} />
            </label>
            <label className="block"><span className="text-stone-600">Role</span>
              <select value={form.role} disabled={isMe} onChange={(e) => setForm({ ...form, role: e.target.value as Customer["role"] })} className={inputClass}>
                <option value="user">Customer</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <div className="flex gap-2 pt-1">
              <button disabled={saving} className="bg-indigo-700 text-white px-4 py-2 rounded-lg disabled:opacity-60">{saving ? "Saving..." : "Save"}</button>
              <button type="button" onClick={() => setEditing(false)} className="border border-stone-300 px-4 py-2 rounded-lg">Cancel</button>
            </div>
          </form>
        ) : (
          <>
            <dl className="space-y-1 text-stone-700">
              <div><dt className="inline text-stone-500">Name: </dt><dd className="inline">{user.name}</dd></div>
              <div><dt className="inline text-stone-500">Email: </dt><dd className="inline">{user.email}</dd></div>
              <div><dt className="inline text-stone-500">Mobile: </dt><dd className="inline">{user.phone || "—"}</dd></div>
              <div><dt className="inline text-stone-500">Role: </dt><dd className="inline">{user.role === "admin" ? "Admin" : "Customer"}</dd></div>
              <div><dt className="inline text-stone-500">Joined: </dt><dd className="inline">{formatDate(user.createdAt)}</dd></div>
              <div><dt className="inline text-stone-500">Last order: </dt><dd className="inline">{user.lastOrderAt ? formatDate(user.lastOrderAt) : "—"}</dd></div>
              <div><dt className="inline text-stone-500">Total paid: </dt><dd className="inline font-semibold">{formatPrice(user.totalSpent)}</dd></div>
            </dl>
            <div className="flex gap-2 mt-3">
              <button onClick={() => setEditing(true)} className="text-indigo-700 border border-indigo-300 hover:bg-indigo-50 px-3 py-1.5 rounded-lg">Edit</button>
              {!isMe && (
                <button onClick={remove} className="text-rose-600 border border-rose-300 hover:bg-rose-50 px-3 py-1.5 rounded-lg">Delete</button>
              )}
            </div>
          </>
        )}
        {error && <p className="text-rose-600 mt-2">{error}</p>}
      </div>

      {/* Saved addresses */}
      <div>
        <h4 className="font-semibold text-stone-900 mb-2">Addresses</h4>
        {!details ? (
          <p className="text-stone-400">Loading...</p>
        ) : addresses.length === 0 && details.orders.length === 0 ? (
          <p className="text-stone-400">No address yet</p>
        ) : (
          <div className="space-y-2">
            {/* saved addresses, or the address from their latest order */}
            {(addresses.length ? addresses : [details.orders[0].shippingAddress]).map((a, i) => (
              <div key={i} className="bg-white border border-stone-200 rounded-lg p-2">
                <p className="text-stone-800">{a.fullName} · {a.phone}</p>
                <p className="text-stone-600">{a.street}, {a.city}, {a.state} - {a.pincode}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Order history */}
      <div>
        <h4 className="font-semibold text-stone-900 mb-2">Orders ({details?.orders.length ?? user.orderCount})</h4>
        {!details ? (
          <p className="text-stone-400">Loading...</p>
        ) : details.orders.length === 0 ? (
          <p className="text-stone-400">No orders yet</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {details.orders.map((o) => (
              <div key={o._id} className="bg-white border border-stone-200 rounded-lg p-2">
                <div className="flex justify-between">
                  <span className="font-medium">{shortId(o._id)}</span>
                  <span className="font-semibold">{formatPrice(o.totalPrice)}</span>
                </div>
                <p className="text-xs text-stone-500 mb-1">{formatDate(o.createdAt)} · {o.paymentMethod}</p>
                <div className="flex flex-wrap gap-1">
                  <OrderStatusBadge status={o.status} />
                  <PaymentStatusBadge status={o.paymentStatus} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}