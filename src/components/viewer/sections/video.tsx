import type { VideoContent } from "@/lib/invitation/types";
import { lineText } from "@/lib/invitation/meta";
import { youtubeId } from "@/lib/invitation/video";
import { Editable } from "../editable";

/** A YouTube video, on the same shared header as 연락하기 / 마음 전하기. Without a usable link the published
 * page shows nothing; the editor preview shows where it will go. */
export function VideoSection({ content, editing }: { content: VideoContent; editing?: boolean }) {
  const video = youtubeId(content.url);
  const title = lineText(content.title);
  if (!video && !editing) return null;
  return (
    <section className="iv-account">
      {content.eyebrow && <div className="acc-eb"><Editable path="eyebrow">{content.eyebrow}</Editable></div>}
      {title && <h3 className="acc-title"><Editable path="title" multiline>{title}</Editable></h3>}
      {video ? (
        <iframe
          className={`iv-video${video.vertical ? " vertical" : ""}`}
          src={`https://www.youtube-nocookie.com/embed/${video.id}`}
          title={title || "영상"}
          loading="lazy"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <p className="acc-note">유튜브 주소를 넣으면 여기에 영상이 보여요.</p>
      )}
    </section>
  );
}
