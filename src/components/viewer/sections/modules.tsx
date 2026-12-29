/**
 * Menu / cost / notice / gallery for themes without their own version. A theme's section styles are nested
 * under its own class, so these reuse the look of the other theme-agnostic sections (계좌, 참석자) instead.
 */
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { lineText } from "@/lib/invitation/meta";
import { photoUrl } from "@/lib/photo";
import type { CostContent, GalleryContent, Line, MenuContent, NoticeContent } from "@/lib/invitation/types";
import { Editable } from "../editable";
import { lightboxTriggerProps } from "../lightbox";
import { Rich } from "../rich-text";
import { Shots } from "../shots";

function Shell({ eyebrow, title, children }: { eyebrow: string; title: Line[]; children: ReactNode }) {
  const text = lineText(title);
  return (
    <section className="iv-account">
      {eyebrow && <div className="acc-eb"><Editable path="eyebrow">{eyebrow}</Editable></div>}
      {text && <h3 className="acc-title mod-title"><Editable path="title" multiline>{text}</Editable></h3>}
      {children}
    </section>
  );
}

export function MenuModule({ content }: { content: MenuContent }) {
  return (
    <Shell eyebrow={content.eyebrow} title={content.title}>
      <div className="acc-list">
        {content.cards.map((c, i) => (
          <div className="acc-card mod-card" key={i}>
            <div className="mod-row">
              <span className="acc-side"><Editable path={`cards.${i}.cat`}>{c.cat}</Editable></span>
              <span className="acc-holder"><Editable path={`cards.${i}.count`}>{c.count}</Editable></span>
            </div>
            <div className="acc-bank"><Editable path={`cards.${i}.heading`}>{c.heading}</Editable></div>
            {c.items.map((it, j) => (
              <div className="mod-row" key={j}>
                <span><Editable path={`cards.${i}.items.${j}.name`}>{it.name}</Editable></span>
                <span className="acc-holder"><Editable path={`cards.${i}.items.${j}.meta`}>{it.meta}</Editable></span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Shell>
  );
}

export function CostModule({ content }: { content: CostContent }) {
  return (
    <Shell eyebrow={content.eyebrow} title={content.title}>
      <div className="acc-list">
        <div className="acc-card mod-card mod-center">
          <div className="acc-side"><Editable path="costEb">{content.costEb}</Editable></div>
          <div className="mod-total"><Editable path="total">{content.total}</Editable></div>
          <div className="acc-holder"><Editable path="split"><Rich lines={[content.split]} /></Editable></div>
        </div>
        {content.info?.map((c, i) => (
          <div className="acc-card" key={i}>
            <span className="acc-holder"><Editable path={`info.${i}.k`}>{c.k}</Editable></span>
            <span className="acc-bank">
              <Editable path={`info.${i}.v`}>{c.v}</Editable>
              {c.u && <Editable path={`info.${i}.u`}>{c.u}</Editable>}
            </span>
          </div>
        ))}
      </div>
    </Shell>
  );
}

export function NoticeModule({ content }: { content: NoticeContent }) {
  return (
    <Shell eyebrow={content.eyebrow} title={content.title}>
      <div className="acc-list">
        {content.items.map((it, i) => (
          <div className="acc-card mod-notice" key={i}>
            <Icon name={it.icon} width={20} height={20} />
            <div className="acc-info">
              <div className="acc-bank"><Editable path={`items.${i}.t`}>{it.t}</Editable></div>
              <div className="acc-holder"><Editable path={`items.${i}.d`}>{it.d}</Editable></div>
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}

export function GalleryModule({ content }: { content: GalleryContent }) {
  const srcs = content.images.map((im) => photoUrl(im.src));
  return (
    <Shell eyebrow={content.eyebrow} title={content.title}>
      <Shots content={content}>
        <div className="mod-grid">
          {srcs.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={src} alt="" loading="lazy" decoding="async" className="iv-lb-src" {...lightboxTriggerProps(srcs, i)} />
          ))}
        </div>
      </Shots>
    </Shell>
  );
}
