import type { CSSProperties } from "react";
import type { BgEffect } from "@/lib/invitation/types";

// A fixed scatter (no Math.random: the server and the browser must render the same thing).
const PIECES = Array.from({ length: 18 }, (_, i) => {
  const duration = 9 + ((i * 5) % 8);
  return {
    left: `${(i * 37 + 3) % 100}%`,
    width: 8 + ((i * 3) % 7),
    height: 8 + ((i * 3) % 7),
    animationDuration: `${duration}s`,
    animationDelay: `-${((i * 2.3) % duration).toFixed(1)}s`, // already mid-fall when the page opens
    "--drift": `${((i * 29) % 90) - 45}px`,
  } as CSSProperties;
});

/** Petals / snow / leaves drifting over the invitation (viewer.css `.iv-fx`). */
export function BgEffectLayer({ effect }: { effect: BgEffect }) {
  return (
    <div className={`iv-fx fx-${effect}`} aria-hidden="true">
      {PIECES.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
}
