import type { CoverContent, Invitation, Section } from "./types";
import { romanticSample } from "./sample-romantic";

/** The quiet wedding looks (charcoal on white / light gray, 명조). Same words and sections as 들꽃 웨딩;
 * only colour, type and cover differ. */
function modern(slug: string, bgColor: string, cover: Partial<CoverContent>): Invitation {
  return {
    ...romanticSample,
    slug,
    accent: "#45454A",
    bgColor,
    textColor: "#222224",
    font: "myeongjo",
    layout: { ...romanticSample.layout, background: "solid" }, // no rose glow around the card on wide screens
    sections: romanticSample.sections.map((s) => {
      if (s.type === "cover") return { ...s, content: { ...s.content, ...cover } };
      if (s.type === "message" || s.type === "ending") return { ...s, content: { ...s.content, flourish: "" } } as Section;
      return s;
    }),
  };
}

export const weddingWhiteSample = modern("wedding-white", "#FFFFFF", {
  layout: "frame",
  image: "wedding_gallery_1",
  eyebrow: "Wedding Invitation",
  connector: "·",
});

export const weddingGraySample = modern("wedding-gray", "#F3F3F2", { tone: "mono", brand: "", seal: "" });
