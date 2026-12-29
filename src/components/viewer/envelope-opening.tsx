"use client";

import { useState } from "react";
import { useGuestName } from "./use-guest-name";

/**
 * Opt-in opening (invitation.opening): a MOMO envelope opens over the invitation, then fades away.
 * The animation is all CSS, so it plays and clears itself before hydration; the button only skips it.
 */
export function EnvelopeOpening({ title, variant = "envelope" }: { title: string; variant?: "envelope" | "curtain" }) {
  const [skipped, setSkipped] = useState(false);
  const name = useGuestName();
  const arrived = name ? `${name}님께 초대장이 도착했어요` : "초대장이 도착했어요";
  if (skipped) return null;
  if (variant === "curtain") {
    // two panels in the invitation's accent part to the sides
    return (
      <button type="button" className="iv-open iv-curtain" aria-label="오프닝 건너뛰기" onClick={() => setSkipped(true)}>
        <span className="iv-open-msg">{arrived}</span>
        <strong className="iv-open-title">{title}</strong>
        <span className="iv-open-hint">눌러서 바로 보기</span>
      </button>
    );
  }
  return (
    <button type="button" className="iv-open" aria-label="오프닝 건너뛰기" onClick={() => setSkipped(true)}>
      <svg viewBox="0 0 200 240" aria-hidden="true">
        <ellipse cx="100" cy="228" rx="52" ry="6" fill="rgba(31,27,46,0.12)" />
        <g stroke="#1A1A2E" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          <path className="flap-back" d="M40 90 L100 45 L160 90 Z" fill="#D9B0B0" />
          <path d="M40 90 H160 V200 Q160 220 140 220 H60 Q40 220 40 200 Z" fill="#F4E4E4" />
          <g className="letter">
            <rect x="52" y="98" width="96" height="100" rx="8" fill="#FFFDF8" />
            <path d="M100 122 c-9 -6 -12 -15 -5 -16 q3 0 5 4 q2 -4 5 -4 c7 1 4 10 -5 16 Z" fill="#C96A6A" stroke="none" />
            <path d="M76 132 H124 M84 142 H116" fill="none" opacity="0.35" />
          </g>
          {/* the front pocket: the letter stays behind it */}
          <path d="M40 90 L100 135 L160 90 V200 Q160 220 140 220 H60 Q40 220 40 200 Z" fill="#FFFFFF" />
          <circle cx="80" cy="170" r="4" fill="#1A1A2E" stroke="none" />
          <circle cx="120" cy="170" r="4" fill="#1A1A2E" stroke="none" />
          <path d="M88 188 Q100 196 112 188" fill="none" strokeWidth="2.5" />
          <circle cx="68" cy="184" r="5" fill="#D9B0B0" opacity="0.7" stroke="none" />
          <circle cx="132" cy="184" r="5" fill="#D9B0B0" opacity="0.7" stroke="none" />
          <path className="flap" d="M40 90 L100 135 L160 90 Z" fill="#D9B0B0" />
          <g className="seal">
            <circle cx="100" cy="133" r="14" fill="#7B2D2E" strokeWidth="2.5" />
            <text x="100" y="139" textAnchor="middle" fontStyle="italic" fontSize="16" fill="#FFFFFF" stroke="none">M</text>
          </g>
        </g>
      </svg>
      <span className="iv-open-msg">{arrived}</span>
      <strong className="iv-open-title">{title}</strong>
      <span className="iv-open-hint">눌러서 바로 보기</span>
    </button>
  );
}
