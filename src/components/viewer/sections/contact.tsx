import type { ContactContent } from "@/lib/invitation/types";
import { lineText } from "@/lib/invitation/meta";
import { dialNumber } from "@/lib/invitation/validate";
import { Editable } from "../editable";

/**
 * "연락하기" — call / text buttons, on the same card look as 마음 전하기.
 * A person without a number isn't shown to guests; `editing` (editor preview) keeps the empty rows visible.
 */
export function ContactSection({ content, editing }: { content: ContactContent; editing?: boolean }) {
  const title = lineText(content.title);
  const people = content.people.map((p) => ({ ...p, dial: dialNumber(p.phone) })).filter((p) => editing || p.dial);
  if (!people.length && !editing) return null;

  return (
    <section className="iv-account">
      {content.eyebrow && <div className="acc-eb"><Editable path="eyebrow">{content.eyebrow}</Editable></div>}
      {title && <h3 className="acc-title"><Editable path="title" multiline>{title}</Editable></h3>}
      {content.note && <p className="acc-note"><Editable path="note">{content.note}</Editable></p>}
      <div className="acc-list">
        {people.map((p, i) => {
          const who = p.name || p.side || p.phone;
          return (
            <div className="acc-card" key={i}>
              <div className="acc-info">
                {p.side && <span className="acc-side">{p.side}</span>}
                {p.name && <div className="acc-bank">{p.name}</div>}
                {!p.dial && <div className="acc-holder">전화번호를 넣으면 버튼이 생겨요</div>}
              </div>
              {p.dial && (
                <div className="ct-actions">
                  <a className="acc-copy" href={`tel:${p.dial}`} aria-label={`${who}에게 전화`}>전화</a>
                  <a className="acc-copy" href={`sms:${p.dial}`} aria-label={`${who}에게 문자`}>문자</a>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
