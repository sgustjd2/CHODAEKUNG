import type { FamilyContent } from "@/lib/invitation/types";
import { lineText } from "@/lib/invitation/meta";
import { Editable } from "../editable";

const written = (s: FamilyContent["sides"][number]) => !!(s.father?.trim() || s.mother?.trim());

/** "혼주" — whose son or daughter each person is. Guests see a line once a parent is written in. */
export function FamilySection({ content, editing }: { content: FamilyContent; editing?: boolean }) {
  const title = lineText(content.title);
  if (!editing && !content.sides.some(written)) return null;

  return (
    <section className="iv-account iv-family">
      {content.eyebrow && <div className="acc-eb"><Editable path="eyebrow">{content.eyebrow}</Editable></div>}
      {title && <h3 className="acc-title"><Editable path="title" multiline>{title}</Editable></h3>}
      {content.sides.map((s, i) =>
        editing || written(s) ? (
          <p key={i}>
            <Editable path={`sides.${i}.father`} placeholder="아버지">{s.father}</Editable>
            {(editing || (s.father?.trim() && s.mother?.trim())) && " · "}
            <Editable path={`sides.${i}.mother`} placeholder="어머니">{s.mother}</Editable>
            의 {s.relation}{" "}
            <strong><Editable path={`sides.${i}.name`} placeholder="이름">{s.name}</Editable></strong>
          </p>
        ) : null,
      )}
      {editing && !content.sides.length && <p>혼주 성함을 넣어 주세요</p>}
    </section>
  );
}
