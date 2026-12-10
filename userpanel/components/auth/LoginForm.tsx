"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { safeRedirect } from "./safeRedirect";

export default function LoginForm() {
  const router = useRouter();
  const redirect = safeRedirect(useSearchParams().get("redirect"));
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.push(redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-stone-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-600";

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <form onSubmit={handleSubmit} className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">
        <h1 className="text-3xl font-serif font-bold text-stone-900 text-center">Welcome Back</h1>
        <p className="text-stone-500 text-center mt-1 mb-6">Login to continue shopping</p>

        {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-lg px-4 py-3 mb-4">{error}</p>}

        <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} mb-4`} />

        <label className="block text-sm font-medium text-stone-700 mb-1">Password</label>
        <div className="relative mb-6">
          <input
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${inputClass} pr-16`}
          />
          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-amber-700">
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <button disabled={loading} className="w-full bg-amber-700 text-white font-semibold py-3 rounded-lg hover:bg-amber-800 disabled:opacity-60">
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="text-center text-sm text-stone-600 mt-6">
          New to DecorNest?{" "}
          <Link href={`/register?redirect=${encodeURIComponent(redirect)}`} className="text-amber-700 font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}