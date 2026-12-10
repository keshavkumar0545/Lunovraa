"use client";
import { FormEvent, useState } from "react";
import { adminApi, AdminUser } from "@/lib/adminApi";
import { writeStorage } from "@/lib/storage";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await adminApi<AdminUser>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (user.role !== "admin") throw new Error("This account does not have admin access");
      localStorage.setItem("admin_token", user.token);
      writeStorage("admin_user", JSON.stringify(user)); // dashboard opens automatically
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full border border-stone-300 rounded-lg px-4 py-2.5 mb-4 focus:outline-none focus:ring-2 focus:ring-amber-600";

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">
        <h1 className="text-2xl font-serif font-bold text-stone-900 text-center">DecorNest Admin</h1>
        <p className="text-stone-500 text-center mt-1 mb-6">Sign in to manage your store</p>
        {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-lg px-4 py-3 mb-4">{error}</p>}
        <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        <label className="block text-sm font-medium text-stone-700 mb-1">Password</label>
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        <button disabled={loading} className="w-full bg-amber-700 text-white font-semibold py-3 rounded-lg hover:bg-amber-800 disabled:opacity-60 mt-2">
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}