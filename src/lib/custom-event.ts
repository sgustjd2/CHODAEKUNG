/** The choices of the "커스텀 이벤트" modal on /templates, shared with the /new wizard and the editor.
 * They travel as `?mood=a,b&sections=x,y`. */

export const MOODS: { id: string; label: string; swatch: string }[] = [
  { id: "warm", label: "따뜻하게", swatch: "var(--wax-soft)" },
  { id: "minimal", label: "미니멀", swatch: "var(--paper-3)" },
  { id: "playful", label: "재미있게", swatch: "var(--peach-soft)" },
  { id: "nature", label: "자연스럽게", swatch: "var(--sage-light)" },
  { id: "fresh", label: "산뜻하게", swatch: "var(--sky-soft)" },
  { id: "elegant", label: "우아하게", swatch: "var(--lilac-soft)" },
  { id: "celebratory", label: "축하하게", swatch: "var(--gold-light)" },
  { id: "bold", label: "강렬하게", swatch: "var(--ink)" },
];

export const SECTION_CHOICES = [
  { id: "time", label: "시간·일정", checked: true },
  { id: "place", label: "장소·지도", checked: true },
  { id: "menu", label: "메뉴·준비물", checked: false },
  { id: "cost", label: "비용·정산", checked: false },
  { id: "attend", label: "참석 여부", checked: true },
  { id: "roster", label: "참가자 명단", checked: false },
  { id: "gallery", label: "갤러리·사진", checked: false },
  { id: "rules", label: "규칙·안내", checked: false },
] as const;

export type SectionChoice = (typeof SECTION_CHOICES)[number]["id"];
