"use client";

import { useContext, useState } from "react";
import { TlSection } from "./tl-section";
import { EditContext } from "../../editable";
import { exampleRow } from "@/lib/invitation/examples";
import type { ChecklistContent } from "@/lib/invitation/types";

export function TimelineChecklist({ content }: { content: ChecklistContent }) {
  const [checked, setChecked] = useState<boolean[]>(content.items.map((i) => !!i.checked));
  // editor only: rows still word for word the template's read as hints (they're left out on publish)
  const examples = (useContext(EditContext)?.defaultContent as ChecklistContent | undefined)?.items;
  return (
    <TlSection eyebrow={content.eyebrow} title={content.title} tint={content.tint}>
      <div className="checklist">
        {content.items.map((it, i) => (
          <div
            key={i}
            className={`check-item${checked[i] ? " checked" : ""}${exampleRow(it, examples) ? " example" : ""}`}
            role="checkbox"
            aria-checked={checked[i]}
            tabIndex={0}
            onClick={() => setChecked((c) => c.map((v, j) => (j === i ? !v : v)))}
          >
            <div className="check-box">
              {checked[i] && (
                <svg fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                  <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <span className="check-text">{it.text}</span>
            <span className="check-owner">{it.owner}</span>
          </div>
        ))}
      </div>
    </TlSection>
  );
}
