import Link from "next/link";

export default function LoginPrompt({ message, redirect }: { message: string; redirect: string }) {
  const r = encodeURIComponent(redirect);
  return (
    <div className="bg-white rounded-2xl shadow-sm max-w-md mx-auto text-center py-12 px-6">
      <div className="text-5xl mb-4">🔒</div>
      <p className="text-stone-600 mb-6">{message}</p>
      <div className="flex justify-center gap-3">
        <Link href={`/login?redirect=${r}`} className="bg-amber-700 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-amber-800">
          Login
        </Link>
        <Link href={`/register?redirect=${r}`} className="border-2 border-amber-700 text-amber-700 font-semibold px-6 py-2.5 rounded-lg hover:bg-amber-50">
          Register
        </Link>
      </div>
    </div>
  );
}