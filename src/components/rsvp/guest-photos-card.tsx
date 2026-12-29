"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteGuestPhotoAction, listGuestPhotosAction } from "@/lib/invitation/actions";
import type { GuestPhoto } from "@/lib/invitation/guest-photos";

/** What guests sent through "하객 사진". Nothing shows for an invitation that neither asks nor has any. */
export function GuestPhotosCard({ slug, editToken }: { slug: string; editToken?: string }) {
  const [state, setState] = useState<{ asks: boolean; photos: GuestPhoto[] } | null>(null);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    listGuestPhotosAction(slug, editToken)
      .then((r) => {
        if (!alive) return;
        if (r.ok) setState(r);
        setError(r.ok ? "" : r.error);
      })
      .catch(() => alive && setError("사진을 불러오지 못했어요"));
    return () => {
      alive = false;
    };
  }, [slug, editToken, round]);

  const remove = async (name: string) => {
    if (!window.confirm("이 사진을 삭제할까요? 되돌릴 수 없어요.")) return;
    const r = await deleteGuestPhotoAction(slug, name, editToken).catch(() => ({ ok: false, error: "지우지 못했어요" }));
    if (!r.ok) return setError(r.error ?? "지우지 못했어요");
    setState((s) => s && { ...s, photos: s.photos.filter((p) => p.name !== name) });
  };

  if (!error && (!state || (!state.asks && !state.photos.length))) return null;
  const photos = state?.photos ?? [];
  return (
    <section className="chart-card gp-card" aria-label="하객 사진">
      <div className="chart-head">
        <div className="chart-t">하객 사진 {photos.length}장</div>
        <Button variant="ghost" size="sm" onClick={() => setRound((n) => n + 1)}>새로고침</Button>
      </div>
      {error && <p className="gp-note" role="alert">{error}</p>}
      {!error && !photos.length && <p className="gp-note">아직 받은 사진이 없어요. 초대장의 ‘하객 사진’ 칸에서 보낸 사진이 여기에 모여요.</p>}
      <ul className="gp-grid">
        {photos.map((p, i) => (
          <li key={p.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`하객 사진 ${i + 1}`} loading="lazy" />
            <div className="gp-actions">
              <a href={p.url} download aria-label={`하객 사진 ${i + 1} 저장`}>저장</a>
              <button type="button" onClick={() => remove(p.name)} aria-label={`하객 사진 ${i + 1} 삭제`}>삭제</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
