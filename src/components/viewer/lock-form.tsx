"use client";

import { useActionState } from "react";
import { unlockInvitationAction } from "@/lib/invitation/actions";

/** The password box of a locked invitation. A right answer sets a cookie and the page redraws itself. */
export function LockForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(unlockInvitationAction, {});
  return (
    <form action={action} style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%", maxWidth: 280 }}>
      <input type="hidden" name="slug" value={slug} />
      <input
        type="password"
        name="password"
        required
        maxLength={40}
        autoComplete="off"
        aria-label="비밀번호"
        placeholder="비밀번호"
        style={{ fontSize: 16, padding: "12px 14px", borderRadius: 12, border: "1px solid var(--line-strong)", background: "var(--card)", color: "var(--ink)", textAlign: "center" }}
      />
      <button type="submit" className="btn btn-wax" disabled={pending} style={{ justifyContent: "center" }}>
        {pending ? "확인 중…" : "열기"}
      </button>
      <p role="alert" style={{ fontSize: 13, color: "var(--wax-onpage)", margin: 0, minHeight: 20 }}>{state.error}</p>
    </form>
  );
}
