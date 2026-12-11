import type { ReactNode } from "react";

// Split-screen layout for Login and Register: photo on the left, form on the right
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-16">
      <div className="grid md:grid-cols-2 overflow-hidden rounded-[2rem] bg-white border border-linen shadow-sm">
        <div className="relative hidden md:block">
          <img
            src="/catalog/auth.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
          <div className="absolute bottom-0 p-10 text-ivory">
            <p className="font-display text-4xl font-semibold leading-tight">
              Elegant display.
              <br />
              <span className="italic text-brass-300">Timeless spaces.</span>
            </p>
            <p className="text-sm text-ivory/80 mt-3">Free delivery · Secure UPI payments · Easy cancellation</p>
          </div>
        </div>

        <div className="p-8 sm:p-12 flex flex-col justify-center">
          <h1 className="font-display text-4xl font-semibold">{title}</h1>
          <p className="text-stone-500 mt-2 mb-8">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}