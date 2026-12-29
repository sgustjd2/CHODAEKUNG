"use client";

import { CCard } from "./c-card";
import { photoUrl } from "@/lib/photo";
import { lightboxTriggerProps } from "../../lightbox";
import type { GalleryContent } from "@/lib/invitation/types";
import { Shots } from "../../shots";

export function CuteGallery({ content }: { content: GalleryContent }) {
  const srcs = content.images.map((im) => photoUrl(im.src));
  return (
    <CCard eb={content.eyebrow} ebVariant="sage" title={content.title}>
      <Shots content={content}>
        <div className="c-gallery">
          {content.images.map((img, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={srcs[i]} alt="" loading="lazy" decoding="async" className="iv-lb-src" {...lightboxTriggerProps(srcs, i)} />
          ))}
        </div>
      </Shots>
    </CCard>
  );
}
