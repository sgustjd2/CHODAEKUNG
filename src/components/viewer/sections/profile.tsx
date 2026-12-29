import type { ProfileContent } from "@/lib/invitation/types";
import { lineText } from "@/lib/invitation/meta";
import { daysSince } from "@/lib/invitation/days";
import { photoUrl } from "@/lib/photo";
import { Editable } from "../editable";

/** "소개" — the people the invitation is about, with an optional "함께한 지 N일". */
export function ProfileSection({ content, editing }: { content: ProfileContent; editing?: boolean }) {
  const title = lineText(content.title);
  const people = content.people.filter((p) => editing || p.name.trim() || p.photo);
  const days = daysSince(content.since);
  if (!people.length && !days && !editing) return null;

  return (
    <section className="iv-account">
      {content.eyebrow && <div className="acc-eb"><Editable path="eyebrow">{content.eyebrow}</Editable></div>}
      {title && <h3 className="acc-title"><Editable path="title" multiline>{title}</Editable></h3>}
      {days && <p className="acc-note" suppressHydrationWarning>함께한 지 {days.toLocaleString("ko-KR")}일</p>}
      <div className="iv-people">
        {people.map((p, i) => (
          <div className="acc-card iv-person" key={i}>
            {p.photo && <img src={photoUrl(p.photo)} alt={p.name || p.role || "소개 사진"} width={96} height={96} loading="lazy" />}
            {p.role && <span className="acc-side">{p.role}</span>}
            <div className="acc-bank">{p.name || "이름을 넣어 주세요"}</div>
            {p.intro && <p>{p.intro}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
