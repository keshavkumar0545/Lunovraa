import Link from "next/link";
import Icon from "./Icons";

export default function LoginPrompt({ message, redirect }: { message: string; redirect: string }) {
  const r = encodeURIComponent(redirect);
  return (
    <div className="card max-w-md mx-auto text-center py-12 px-8">
      <span className="w-16 h-16 rounded-full bg-sand text-brass-600 flex items-center justify-center mx-auto mb-5">
        <Icon name="lock" className="w-7 h-7" />
      </span>
      <p className="font-display text-2xl font-semibold mb-2">Login required</p>
      <p className="text-stone-600 mb-7">{message}</p>
      <div className="flex justify-center gap-3">
        <Link href={`/login?redirect=${r}`} className="btn-primary !py-2.5">Login</Link>
        <Link href={`/register?redirect=${r}`} className="btn-outline !py-2.5">Register</Link>
      </div>
    </div>
  );
}
