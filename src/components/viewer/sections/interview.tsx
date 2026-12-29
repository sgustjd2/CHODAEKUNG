import type { InterviewContent } from "@/lib/invitation/types";
import { lineText } from "@/lib/invitation/meta";
import { Editable } from "../editable";

/** Question-and-answer cards, on the same look as 연락하기. Unanswered questions aren't shown to guests. */
export function InterviewSection({ content, editing }: { content: InterviewContent; editing?: boolean }) {
  const title = lineText(content.title);
  const items = content.items.filter((x) => editing || (x.q.trim() && x.a.trim()));
  if (!items.length && !editing) return null;

  return (
    <section className="iv-account">
      {content.eyebrow && <div className="acc-eb"><Editable path="eyebrow">{content.eyebrow}</Editable></div>}
      {title && <h3 className="acc-title"><Editable path="title" multiline>{title}</Editable></h3>}
      <div className="acc-list">
        {items.map((x, i) => (
          <div className="acc-card iv-qa" key={i}>
            {/* marked editable so a question nobody touched is left out on publish (splitExamples) */}
            <div className="acc-side"><Editable path={`items.${i}.q`} placeholder="질문을 넣어 주세요">{x.q}</Editable></div>
            <p><Editable path={`items.${i}.a`} placeholder="답을 넣으면 손님에게 보여요">{x.a}</Editable></p>
          </div>
        ))}
      </div>
    </section>
  );
}
