import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedInvitation, isInvitationIndexable } from "@/lib/invitation/store";
import { invitationMeta } from "@/lib/invitation/meta";
import { isClosed } from "@/lib/invitation/closing";
import { InvitationViewer } from "@/components/viewer/invitation-viewer";
import { NoticeScreen } from "@/components/ui/notice-screen";
import "@/components/viewer/viewer.css";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const inv = await getPublishedInvitation(slug);
  if (!inv) return { title: "초대장을 찾을 수 없어요 · 초대쿵" };
  const { title, description } = invitationMeta(inv);
  // a closed invitation keeps its name only: no date or place in the link preview
  if (isClosed(inv)) return { title: `${title} · 초대쿵`, robots: { index: false, follow: true } };
  // Keep unlisted invitations out of search (privacy); only explicitly-Public ones are indexable.
  const indexable = await isInvitationIndexable(slug);
  return {
    title: `${title} · 초대쿵`,
    description,
    robots: indexable ? undefined : { index: false, follow: true },
    // og:image / twitter:image come from the sibling opengraph-image route (a composed 1200×630
    // card) — don't set images here or it suppresses that file convention.
    openGraph: { title, description, type: "website", siteName: "초대쿵" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Live DB invitation when configured, else a curated sample (local/demo). Unknown → 404.
  const invitation = await getPublishedInvitation(slug);
  if (!invitation) notFound();
  if (isClosed(invitation)) {
    return (
      <NoticeScreen
        eyebrow={invitationMeta(invitation).title}
        title="마감된 초대장이에요"
        body="행사가 끝나 초대장이 닫혔어요. 함께해 주셔서 감사합니다."
        cta={{ href: "/", label: "나도 초대장 만들기" }}
      />
    );
  }
  return <InvitationViewer invitation={invitation} />;
}
