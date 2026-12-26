"use client";
import Link from "next/link";
import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import AuthShell from "./AuthShell";
import { safeRedirect } from "./safeRedirect";

type Fields = { name: string; email: string; phone: string; password: string; confirm: string };
type Errors = Partial<Record<keyof Fields, string>>;

// Check every field and return a message for each wrong one
function validate(f: Fields): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = "Please enter your full name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "Please enter a valid email address";
  if (!/^[6-9]\d{9}$/.test(f.phone)) e.phone = "Enter a valid 10-digit mobile number";
  if (f.password.length < 6) e.password = "Password must be at least 6 characters";
  else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = "Use both letters and numbers";
  if (f.confirm !== f.password) e.confirm = "Passwords do not match";
  return e;
}

export default function RegisterForm() {
  const router = useRouter();
  const redirect = safeRedirect(useSearchParams().get("redirect"));
  const { register } = useAuth();
  const [form, setForm] = useState<Fields>({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (key: keyof Fields) => (e: ChangeEvent<HTMLInputElement>) => {
    const value = key === "phone" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), phone: form.phone, password: form.password });
      router.push(redirect);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Registration failed");
      setLoading(false);
    }
  };

  const field = (key: keyof Fields, label: string, type = "text", extra: Record<string, string> = {}, wide = false) => (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="block text-xs font-medium text-stone-600 mb-1.5 tracking-wide">{label}</span>
      <input
        type={type}
        value={form[key]}
        onChange={set(key)}
        {...extra}
        className={`input ${errors[key] ? "!border-rose-400 focus:!ring-rose-100" : ""}`}
      />
      {errors[key] && <span className="block text-xs text-rose-600 mt-1">{errors[key]}</span>}
    </label>
  );

  return (
    <AuthShell title="Create account" subtitle="Join LUNOVRA to order, track deliveries and save your address.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {serverError && <p className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3">{serverError}</p>}

        <div className="grid sm:grid-cols-2 gap-4">
          {field("name", "Full name", "text", { autoComplete: "name" }, true)}
          {field("email", "Email", "email", { autoComplete: "email" })}
          {field("phone", "Mobile number", "tel", { inputMode: "numeric", placeholder: "10-digit mobile" })}
          {field("password", "Password", "password", { autoComplete: "new-password", placeholder: "Letters + numbers" })}
          {field("confirm", "Confirm password", "password", { autoComplete: "new-password" })}
        </div>

        <button disabled={loading} className="lv-btn lv-btn-block">
          {loading ? "Creating account..." : "Create Account"}
        </button>

        <p className="text-center text-sm text-stone-600 pt-2">
          Already have an account?{" "}
          <Link href={`/login?redirect=${encodeURIComponent(redirect)}`} className="text-brass-700 font-medium hover:underline">
            Login
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
