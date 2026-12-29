"use client";

import { useState } from "react";
import type { GuestPhotosContent } from "@/lib/invitation/types";
import { lineText } from "@/lib/invitation/meta";
import { shrinkForUpload } from "@/lib/image-shrink";
import { Editable } from "../editable";

const PER_GO = 10;

/** "하객 사진" — guests send photos to the creator. Nothing sent is shown here: only the creator sees them. */
export function GuestPhotosSection({ content, slug, preview }: { content: GuestPhotosContent; slug: string; preview?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const title = lineText(content.title);

  const send = async (files: File[]) => {
    const picked = files.slice(0, PER_GO);
    setBusy(true);
    let sent = 0;
    let failed = "";
    for (const [i, file] of picked.entries()) {
      setStatus(`${i + 1}/${picked.length} 보내는 중…`);
      // always re-encoded: smaller, and the camera's location data stays on the guest's phone
      const photo = await shrinkForUpload(file, 2048, 0.85, true).catch(() => file);
      if (photo === file) {
        failed = "읽을 수 없는 사진은 빼고 보냈어요. JPG로 바꿔 다시 시도해 주세요.";
        continue;
      }
      const body = new FormData();
      body.set("slug", slug);
      body.set("photo", photo);
      const res = await fetch("/api/guest-photos", { method: "POST", body })
        .then((r) => r.json() as Promise<{ ok: boolean; error?: string }>)
        .catch(() => null);
      if (res?.ok) sent++;
      else failed = res?.error ?? "연결이 끊겨 보내지 못했어요. 다시 시도해 주세요.";
    }
    setBusy(false);
    const over = files.length > PER_GO ? `한 번에 ${PER_GO}장까지 보낼 수 있어요.` : "";
    setStatus([sent ? `${sent}장 보냈어요. 고마워요!` : "", failed, over].filter(Boolean).join(" "));
  };

  return (
    <section className="iv-account">
      {content.eyebrow && <div className="acc-eb"><Editable path="eyebrow">{content.eyebrow}</Editable></div>}
      {title && <h3 className="acc-title"><Editable path="title" multiline>{title}</Editable></h3>}
      {content.note && <p className="acc-note"><Editable path="note">{content.note}</Editable></p>}
      <label className="acc-copy gp-send" aria-disabled={preview || busy}>
        {busy ? "보내는 중…" : "사진 보내기"}
        <input
          type="file"
          accept="image/*"
          multiple
          className="gp-input"
          disabled={preview || busy}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (files.length) void send(files);
          }}
        />
      </label>
      <p className="gp-status" role="status">{status}</p>
      <p className="gp-fine">{preview ? "발행한 초대장에서 하객이 사진을 보낼 수 있어요." : "보낸 사진은 초대한 분만 볼 수 있어요."}</p>
    </section>
  );
}
