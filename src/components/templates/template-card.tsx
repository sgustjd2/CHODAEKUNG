"use client";

import { Fragment } from "react";
import { useRouter } from "next/navigation";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { templateHref } from "@/lib/template-samples";

export type Template = {
  img: string;
  imgFilter?: string;
  badge?: { text: string; kind?: "free" | "pro" | "new" };
  catTag: string;
  name: ReactNode;
  meta: string[];
  fav?: boolean;
  /** Extra search words that the visible copy doesn't contain. */
  keywords?: string;
};

export function TemplateCard({ img, imgFilter, badge, catTag, name, meta, fav = false, onToggleFav }: Template & { onToggleFav: () => void }) {
  const router = useRouter();
  const imgStyle: CSSProperties | undefined = imgFilter ? { filter: imgFilter } : undefined;
  const go = () => router.push(templateHref(img));
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      go();
    }
  };
  return (
    <div className="tpl" role="link" tabIndex={0} onClick={go} onKeyDown={onKey} style={{ cursor: "pointer" }} aria-label={`${catTag} 템플릿으로 시작`}>
      <div className="thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/assets/photos/${img}.jpg`} alt="" style={imgStyle} loading="lazy" decoding="async" />
        {badge && (
          <div className={["badge", badge.kind].filter(Boolean).join(" ")}>{badge.text}</div>
        )}
        <button
          type="button"
          className={["fav", fav ? "active" : ""].filter(Boolean).join(" ")}
          aria-pressed={fav}
          aria-label={fav ? "즐겨찾기 해제" : "즐겨찾기"}
          onClick={(e) => { e.stopPropagation(); onToggleFav(); }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <svg
            viewBox="0 0 24 24"
            fill={fav ? "currentColor" : "none"}
            stroke={fav ? "none" : "currentColor"}
            strokeWidth={2}
          >
            <use href={`/assets/moi-symbols.svg#${fav ? "ic-heart-fill" : "ic-heart"}`} />
          </svg>
        </button>
      </div>
      <div className="info">
        <div className="cat-tag">{catTag}</div>
        <div className="name">{name}</div>
        <div className="meta">
          {meta.map((m, i) => (
            <Fragment key={i}>
              {i > 0 && <span className="dot" />}
              <span>{m}</span>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
