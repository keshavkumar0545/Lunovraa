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

  const inputClass =
    "w-full border border-stone-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500";

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between bg-stone-950 text-white p-12 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-amber-600/20 blur-3xl" />
        <div className="absolute -left-24 bottom-0 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="w-10 h-10 rounded-lg bg-amber-600 font-serif font-bold text-xl flex items-center justify-center">D</span>
          <span className="text-xl font-semibold">DecorNest</span>
        </div>
        <div className="relative">
          <h2 className="text-4xl font-serif font-bold leading-tight">Run your store<br />from one place.</h2>
          <p className="text-stone-400 mt-4 max-w-sm">Track UPI payments, ship orders, manage products and keep customers updated by email.</p>
        </div>
        <p className="relative text-sm text-stone-500">DecorNest Admin Console</p>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center p-6 bg-stone-50">
        <form onSubmit={handleSubmit} className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <span className="w-9 h-9 rounded-lg bg-amber-600 text-white font-serif font-bold flex items-center justify-center">D</span>
            <span className="text-lg font-semibold">DecorNest</span>
          </div>
          <h1 className="text-2xl font-semibold text-stone-900">Sign in to Admin</h1>
          <p className="text-stone-500 text-sm mt-1 mb-8">Enter your admin email and password.</p>
          {error && <p className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg px-4 py-3 mb-5">{error}</p>}
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Email</label>
          <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} mb-4`} />
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Password</label>
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} mb-6`} />
          <button disabled={loading} className="w-full bg-amber-600 text-white font-semibold py-2.5 rounded-lg hover:bg-amber-700 disabled:opacity-60 shadow-sm">
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}