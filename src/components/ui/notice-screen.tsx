import type { ReactNode } from "react";
import Link from "next/link";

/** A full page that only has something to tell (the 404, a closed invitation) or to ask (a locked one). */
export function NoticeScreen({ eyebrow, title, body, cta, children }: { eyebrow?: string; title: string; body: string; cta?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        padding: "40px 24px",
        textAlign: "center",
        background: "var(--paper)",
        color: "var(--ink)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="초대쿵" width={72} height={72} />
      {eyebrow && <p style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-3)", margin: "8px 0 -8px" }}>{eyebrow}</p>}
      <h1 style={{ fontSize: 22, fontWeight: 800, margin: "8px 0 0", letterSpacing: "-0.01em" }}>{title}</h1>
      <p style={{ fontSize: 14, color: "var(--ink-3)", lineHeight: 1.6, margin: 0, maxWidth: 320 }}>{body}</p>
      {children}
      {cta && (
        <Link href={cta.href} className="btn btn-wax" style={{ marginTop: 6, textDecoration: "none" }}>
          {cta.label}
        </Link>
      )}
    </main>
  );
}
