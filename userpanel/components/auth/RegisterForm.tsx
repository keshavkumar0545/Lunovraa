"use client";
import Link from "next/link";
import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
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

  const field = (key: keyof Fields, label: string, type = "text", extra: Record<string, string> = {}) => (
    <div className="mb-4">
      <label className="block text-sm font-medium text-stone-700 mb-1">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={set(key)}
        {...extra}
        className={`w-full border rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 ${
          errors[key] ? "border-rose-400 focus:ring-rose-400" : "border-stone-300 focus:ring-amber-600"
        }`}
      />
      {errors[key] && <p className="text-xs text-rose-600 mt-1">{errors[key]}</p>}
    </div>
  );

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <form onSubmit={handleSubmit} noValidate className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">
        <h1 className="text-3xl font-serif font-bold text-stone-900 text-center">Create Account</h1>
        <p className="text-stone-500 text-center mt-1 mb-6">Join DecorNest and start decorating</p>

        {serverError && <p className="bg-rose-50 text-rose-700 text-sm rounded-lg px-4 py-3 mb-4">{serverError}</p>}

        {field("name", "Full Name", "text", { autoComplete: "name" })}
        {field("email", "Email", "email", { autoComplete: "email" })}
        {field("phone", "Mobile Number", "tel", { inputMode: "numeric", placeholder: "10-digit mobile number" })}
        {field("password", "Password", "password", { autoComplete: "new-password", placeholder: "At least 6 characters, letters + numbers" })}
        {field("confirm", "Confirm Password", "password", { autoComplete: "new-password" })}

        <button disabled={loading} className="w-full bg-amber-700 text-white font-semibold py-3 rounded-lg hover:bg-amber-800 disabled:opacity-60 mt-2">
          {loading ? "Creating account..." : "Create Account"}
        </button>

        <p className="text-center text-sm text-stone-600 mt-6">
          Already have an account?{" "}
          <Link href={`/login?redirect=${encodeURIComponent(redirect)}`} className="text-amber-700 font-medium hover:underline">
            Login
          </Link>
        </p>
      </form>
    </div>
  );
}