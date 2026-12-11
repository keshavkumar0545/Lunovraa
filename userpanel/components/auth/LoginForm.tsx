"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import AuthShell from "./AuthShell";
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

  return (
    <AuthShell title="Welcome back" subtitle="Login to continue shopping with LUNOVRA.">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <p className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl px-4 py-3">{error}</p>}

        <label className="block">
          <span className="block text-xs font-medium text-stone-600 mb-1.5 tracking-wide">Email</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
        </label>

        <label className="block">
          <span className="block text-xs font-medium text-stone-600 mb-1.5 tracking-wide">Password</span>
          <span className="relative block">
            <input
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input pr-16"
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-brass-700">
              {showPassword ? "HIDE" : "SHOW"}
            </button>
          </span>
        </label>

        <button disabled={loading} className="btn-primary w-full !py-3.5">
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="text-center text-sm text-stone-600 pt-2">
          New to LUNOVRA?{" "}
          <Link href={`/register?redirect=${encodeURIComponent(redirect)}`} className="text-brass-700 font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}