"use client";

import { isValidElement, useState } from "react";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { CategoryNav } from "@/components/templates/category-nav";
import { TemplateCard, type Template } from "@/components/templates/template-card";

export type Category = {
  id: string;
  navLabel: string;
  iconName: string;
  iconClass: string;
  eb: string;
  title: ReactNode;
  desc: string;
  /** Extra search words that the visible copy doesn't contain. */
  keywords?: string;
  templates: Template[];
};

type Sort = "인기순" | "최신순" | "이름순";

/** Plain text of a title written as JSX (`<>들꽃 <em>웨딩</em></>`), for search and name sort. */
const textOf = (node: ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : "";
};

// 인기순 = the curated order in the data. 최신순 = "신규" badges first (templates carry no date).
const sortTemplates = (list: Template[], sort: Sort) => {
  if (sort === "이름순") return [...list].sort((a, b) => textOf(a.name).localeCompare(textOf(b.name), "ko"));
  if (sort === "최신순") {
    const isNew = (t: Template) => Number(Boolean(t.badge?.text.includes("신규")));
    return [...list].sort((a, b) => isNew(b) - isNew(a));
  }
  return list;
};

/** Category nav, search + sort, and the card grid. `children` sits between the search row and the grid. */
export function TemplateGallery({ categories, children }: { categories: Category[]; children?: ReactNode }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("인기순");
  // Held here, not in the card, so a heart survives the card being filtered out and back.
  const [favs, setFavs] = useState(() => new Set(categories.flatMap((c) => c.templates.filter((t) => t.fav).map((t) => t.img))));
  const toggleFav = (img: string) =>
    setFavs((prev) => {
      const next = new Set(prev);
      if (!next.delete(img)) next.add(img);
      return next;
    });

  // Every typed word must appear somewhere in the card's or its category's text.
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible = categories
    .map((c) => ({
      ...c,
      templates: sortTemplates(
        c.templates.filter((t) => {
          const hay = [textOf(c.title), c.desc, c.keywords, t.catTag, textOf(t.name), ...t.meta, t.badge?.text, t.keywords].join(" ").toLowerCase();
          return words.every((w) => hay.includes(w));
        }),
        sort,
      ),
    }))
    .filter((c) => c.templates.length > 0);

  return (
    <>
      {/* CATEGORY QUICK NAV (scroll-spy + smooth scroll). All chips stay, so the search box below doesn't
          jump as you type; categories without results are dimmed. */}
      <CategoryNav items={categories.map((c) => ({ id: c.id, label: c.navLabel, iconName: c.iconName, empty: !visible.some((v) => v.id === c.id) }))} />

      {/* SEARCH */}
      <div className="search-wrap">
        <div className="search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input type="text" aria-label="템플릿 검색" placeholder="템플릿 검색 · 예: 미니멀 웨딩, 조기축구, 캠핑장" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="sort">
          정렬
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="템플릿 정렬 기준">
            <option>인기순</option>
            <option>최신순</option>
            <option>이름순</option>
          </select>
        </div>
      </div>

      {/* Out of the way while there are results, or they sit below the fold on a phone. */}
      <div hidden={words.length > 0 && visible.length > 0}>{children}</div>

      {/* Always in the DOM so screen readers hear the empty result when it appears. */}
      <p className="tpl-empty" role="status">
        {visible.length === 0 ? `“${q.trim()}”에 맞는 템플릿이 없어요. 다른 단어로 찾아보거나 빈 캔버스로 시작해 보세요.` : ""}
      </p>

      {/* CATEGORY SECTIONS */}
      {visible.map((c) => (
        <section className="cat-section" id={c.id} key={c.id}>
          <div className="cat-header">
            <div className="cat-header-left">
              <div className={`cat-icon ${c.iconClass}`}>
                <Icon name={c.iconName} />
              </div>
              <div>
                <div className="cat-eb">{c.eb}</div>
                <h2 className="cat-title">{c.title}</h2>
                <p className="cat-desc">{c.desc}</p>
              </div>
            </div>
          </div>
          <div className="grid">
            {c.templates.map((t) => (
              <TemplateCard key={t.img} {...t} fav={favs.has(t.img)} onToggleFav={() => toggleFav(t.img)} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
