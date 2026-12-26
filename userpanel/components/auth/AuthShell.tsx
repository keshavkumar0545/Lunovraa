import type { ReactNode } from "react";

// Centered layout for Log in and Create account (same look as the LUNOVRA demo)
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="lv-wrap lv-small lv-page">
      <h1 className="lv-page-title">{title}</h1>
      <p className="lv-center lv-muted" style={{ margin: "0 0 28px", fontSize: 14.5 }}>{subtitle}</p>
      {children}
    </div>
  );
}
