import type { ReactNode } from "react";
import type { GalleryContent } from "@/lib/invitation/types";
import { photoUrl } from "@/lib/photo";
import { lightboxTriggerProps } from "./lightbox";

/** A gallery's photos: the theme's own arrangement (`children`), or one the creator picked, which looks
 * the same on every theme. */
export function Shots({ content, children }: { content: GalleryContent; children: ReactNode }) {
  if (!content.layout || content.layout === "theme") return <>{children}</>;
  const srcs = content.images.map((im) => photoUrl(im.src));
  return (
    <div className={`iv-shots iv-shots-${content.layout}`}>
      {srcs.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={src} alt="" loading="lazy" decoding="async" className="iv-lb-src" {...lightboxTriggerProps(srcs, i)} />
      ))}
    </div>
  );
}
