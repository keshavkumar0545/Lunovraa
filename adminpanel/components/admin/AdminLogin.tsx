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
    "w-full bg-white border border-stone-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 transition";

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-stone-50">
      {/* Brand panel with a photo */}
      <div className="hidden lg:flex flex-col justify-between relative overflow-hidden text-white p-12">
        <img src="/brand/login.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1f1c1a]/90 via-[#1f1c1a]/45 to-[#1f1c1a]/30" />
        <img src="/brand/lunovra-lockup.png" alt="LUNOVRA" className="relative w-52 brightness-0 invert opacity-95" />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-indigo-200 mb-4">Admin Console</p>
          <h2 className="font-display text-5xl leading-[1.1]">Run your store<br />from one place.</h2>
          <p className="text-white/75 mt-5 max-w-sm leading-relaxed">Track UPI payments, ship orders, manage products and keep customers updated by email.</p>
        </div>
        <p className="relative text-sm text-white/55">© 2026 LUNOVRA · Elegant Display. Timeless Spaces.</p>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <form onSubmit={handleSubmit} className="w-full max-w-sm">
          <img src="/brand/lunovra-lockup.png" alt="LUNOVRA" className="lg:hidden w-44 mb-10" />
          <h1 className="font-display text-4xl text-stone-900">Welcome back</h1>
          <p className="text-stone-500 text-sm mt-2 mb-8">Sign in with your admin email and password.</p>
          {error && <p className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg px-4 py-3 mb-5">{error}</p>}
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Email</label>
          <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} mb-4`} />
          <label className="block text-sm font-medium text-stone-700 mb-1.5">Password</label>
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} mb-6`} />
          <button disabled={loading} className="w-full bg-[#262321] text-white font-semibold py-3 rounded-lg hover:bg-indigo-700 disabled:opacity-60 shadow-sm transition">
            {loading ? "Signing in..." : "Sign in"}
          </button>
          <p className="text-xs text-stone-400 text-center mt-8">Only LUNOVRA admin accounts can sign in here.</p>
        </form>
      </div>
    </div>
  );
}
