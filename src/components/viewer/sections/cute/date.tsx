import { CCard } from "./c-card";
import { Editable } from "../../editable";
import { DdayPill, LiveCells } from "../../live-countdown";
import type { DateContent } from "@/lib/invitation/types";

export function CuteDate({ content, target }: { content: DateContent; target?: string }) {
  return (
    <CCard eb={content.eyebrow} ebVariant="butter" title={content.title}>
      {content.pill && (
        <DdayPill target={target}>
          <Editable path="pill.text">{content.pill.text}</Editable>
        </DdayPill>
      )}
      {content.countdown && <LiveCells target={target} kind="c" />}
    </CCard>
  );
}
