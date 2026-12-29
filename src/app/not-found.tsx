import { NoticeScreen } from "@/components/ui/notice-screen";

/** Branded 404 — shown for unknown routes and for invitation links that no longer resolve
 * (deleted, draft, or mistyped), so recipients of a dead share link get a friendly page
 * instead of a stray sample invitation. */
export default function NotFound() {
  return (
    <NoticeScreen
      title="초대장을 찾을 수 없어요"
      body="링크가 만료되었거나 삭제되었을 수 있어요. 주소를 다시 확인해 주세요."
      cta={{ href: "/", label: "초대쿵 홈으로" }}
    />
  );
}
