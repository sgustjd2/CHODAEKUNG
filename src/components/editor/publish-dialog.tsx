"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { QrCode, downloadQrPng } from "@/components/ui/qr-code";
import { ensureKakao, kakaoEnabled } from "@/lib/kakao";
import { lockedMeta, invitationMeta } from "@/lib/invitation/meta";
import { withGuest } from "@/lib/invitation/guest";
import { publishInvitationAction } from "@/lib/invitation/actions";
import { cleanPassword, LIMITS } from "@/lib/invitation/validate";
import { metaFor } from "@/components/editor/editor-shared";
import { PhotoUpload } from "@/components/editor/content-editors";
import type { ExampleReport } from "@/lib/invitation/examples";
import { isClosed } from "@/lib/invitation/closing";
import type { Invitation } from "@/lib/invitation/types";
import type { Visibility } from "@/lib/invitation/store";

const VIS: { id: "draft" | "unlisted" | "public"; name: string; tag: string; desc: string }[] = [
  { id: "draft", name: "Draft", tag: "나만", desc: "제작자만 볼 수 있는 초안 상태. 아직 준비 중이라면." },
  { id: "unlisted", name: "Unlisted", tag: "링크만", desc: "URL을 아는 사람만 볼 수 있어요. 검색 노출 없음. (권장)" },
  { id: "public", name: "Public", tag: "검색 노출", desc: "누구나 검색·발견할 수 있어요." },
];

export function PublishDialog({
  open,
  onClose,
  invitation,
  prepare,
  title,
  editToken,
  saved,
  locked,
  onPublished,
  onShareChange,
}: {
  open: boolean;
  onClose: () => void;
  invitation: Invitation;
  /** Checks the draft for untouched template examples: `data` is what gets stored (not what the dialog
   * previews; falls back to `invitation`), the rest is shown before publishing. */
  prepare?: () => ExampleReport;
  title: string;
  editToken?: string;
  /** Who can see the copy on the server; undefined while there is none. */
  saved?: Visibility;
  /** The copy on the server has a password. */
  locked?: boolean;
  onPublished: (r: { slug: string; editToken: string; url: string; updatedAt: string; visibility: Visibility; locked: boolean }) => void;
  onShareChange: (share: Invitation["share"]) => void;
}) {
  // Until one is picked here, keep what it already has — republishing must not change who can see it.
  const [picked, setVis] = useState<"draft" | "unlisted" | "public" | null>(null);
  const vis = picked ?? (saved === "published" ? "public" : "unlisted");
  // empty = leave the lock as it is; the checkbox takes it off
  const [password, setPassword] = useState("");
  const [takeOff, setTakeOff] = useState(false);
  const newPassword = vis === "draft" ? undefined : takeOff ? "" : cleanPassword(password) || undefined;
  const willLock = newPassword === undefined ? !!locked : newPassword !== "";
  const [plat, setPlat] = useState<"og" | "kakao" | "qr">("og");
  const [copied, setCopied] = useState(false);
  const [guest, setGuest] = useState("");
  const [origin, setOrigin] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [examples, setExamples] = useState<ExampleReport | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  // Read once per opening: the draft can't change behind the dialog.
  useEffect(() => {
    if (open) setExamples(prepare?.() ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // A11y (CLAUDE.md §10): while open, move focus into the dialog, trap Tab, close on Escape,
  // and restore focus to whatever opened it on close.
  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement as HTMLElement | null;
    modalRef.current?.focus();
    const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const modal = modalRef.current;
      if (!modal) return;
      const nodes = Array.from(modal.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!modal.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      triggerRef.current?.focus?.();
    };
  }, [open, onClose]);

  const slug = invitation.slug;
  // The link opens only once it is published for others (a draft, or an unsaved "/i/new", doesn't).
  const linked = !!saved && saved !== "draft";
  // exactly what the link card will say: the creator's own words, else what the content gives
  const meta = willLock ? lockedMeta : invitationMeta;
  const { title: cardTitle, description: desc, image: img } = meta(invitation);
  const auto = meta({ ...invitation, share: undefined });
  const displayHost = (origin || "https://chodaekung.com").replace(/^https?:\/\//, "");
  const base = origin || "https://chodaekung.com";
  const shareUrl = `${base}/i/${slug}`;
  // Share-card image: the composed 1200×630 OG card once published; the raw cover as a
  // pre-publish approximation (the card route needs a real published slug to render).
  // (a freshly picked share photo shows as itself: the composed card only changes on the next publish)
  const cardImg = linked && !invitation.share?.image ? `${base}/i/${slug}/opengraph-image` : /^https?:\/\//.test(img) ? img : img && `${base}${img}`;

  // Guard the share actions so a link nobody can open is never shared.
  const requirePublished = () => {
    if (linked) return true;
    setMsg({ ok: false, text: "먼저 아래 ‘발행하기’를 눌러 초대장을 발행해 주세요." });
    return false;
  };
  const copy = () => {
    if (!requirePublished()) return;
    navigator.clipboard?.writeText(withGuest(shareUrl, guest)).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  const nativeShare = () => {
    if (!requirePublished()) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({ title: cardTitle, url: shareUrl }).catch(() => {});
    } else {
      copy();
    }
  };
  // Real KakaoTalk share (falls back to copying the link when the Kakao key isn't set).
  const shareKakao = async () => {
    if (!requirePublished()) return;
    if (!kakaoEnabled()) {
      copy();
      setMsg({ ok: true, text: "링크를 복사했어요. (카카오 공유는 키 설정 후 동작해요)" });
      return;
    }
    const K = await ensureKakao();
    if (!K) {
      copy();
      return;
    }
    try {
      // Scrap the published URL (uses its OG tags / 1200×630 card) instead of a custom feed template:
      // scrap cards open on both PC and mobile KakaoTalk, whereas feed templates are mobile-only.
      K.Share.sendScrap({ requestUrl: shareUrl });
    } catch {
      copy();
    }
  };
  const saveQrPng = () => {
    if (!requirePublished()) return;
    downloadQrPng(shareUrl, `chodaekung-${slug}-qr.png`);
  };
  const publish = async () => {
    if (newPassword && newPassword.length < LIMITS.passwordMin) {
      setMsg({ ok: false, text: `비밀번호는 ${LIMITS.passwordMin}자 이상 넣어 주세요.` });
      return;
    }
    setBusy(true);
    setMsg(null);
    const visibility = vis === "public" ? "published" : vis === "unlisted" ? "unlisted" : "draft";
    const data = prepare ? prepare().data : invitation;
    const res = await publishInvitationAction({ slug, title, theme: invitation.theme, data, visibility, editToken, password: newPassword });
    setBusy(false);
    if (res.ok) {
      // the server may keep it a draft: an admin takedown sticks
      if (res.visibility === "draft" && visibility !== "draft") setMsg({ ok: false, text: "관리자가 공개를 중지한 초대장이에요. 내용은 저장했지만 공개되지 않아요." });
      else setMsg({ ok: true, text: visibility === "draft" ? "초안으로 저장했어요. 링크를 공유하려면 ‘링크만’이나 ‘검색 노출’로 바꿔 발행해 주세요." : "발행됐어요! 아래 링크를 공유하세요." });
      onPublished({ slug: res.slug, editToken: res.editToken, url: res.url, updatedAt: res.updatedAt, visibility: res.visibility, locked: willLock });
      setPassword("");
      setTakeOff(false);
    } else {
      setMsg({ ok: false, text: res.error });
    }
  };

  return (
    <div
      className={`pub-overlay${open ? " open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!open}
      inert={!open}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="pub-modal" ref={modalRef} tabIndex={-1}>
        <button className="pub-close" aria-label="닫기" onClick={onClose}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        {/* LEFT: preview */}
        <div className="pub-left">
          <div className="m-eb">Publish &amp; Share</div>
          <h2 className="m-title">
            이제 <em>나눌</em>
            <br />
            시간이에요.
          </h2>
          <p className="m-sub">공유하면 이렇게 보여요. 카카오, 인스타, 문자 어디에서든 자연스러운 초대장 카드가 자동으로 생성됩니다.</p>

          <div className="platform-tabs">
            {(["og", "kakao", "qr"] as const).map((p) => (
              <button key={p} className={`pt${plat === p ? " active" : ""}`} onClick={() => setPlat(p)}>
                {p === "og" ? "Web · OG" : p === "kakao" ? "Kakao" : "QR"}
              </button>
            ))}
          </div>

          {plat === "og" && (
            <div className="og-preview">
              <div className="og-img" style={{ backgroundImage: cardImg ? `url('${cardImg}')` : undefined }}>
                <div className="og-badge">Open Graph · 1200 × 630</div>
              </div>
              <div className="og-body">
                <div className="og-title">{cardTitle}</div>
                <div className="og-desc">{desc}</div>
                <div className="og-url">
                  <Icon name="moi-mark" viewBox="0 0 48 48" /> {displayHost}/i/{slug}
                </div>
              </div>
            </div>
          )}

          {plat === "kakao" && (
            <div className="kakao-preview">
              <div className="kh">
                <Icon name="ic-user-group" /> 초대 준비방
              </div>
              <div className="km">
                <div className="kav">나</div>
                <div className="kb">초대장 나왔어요 :) 꼭 와주세요</div>
              </div>
              <div className="kc">
                <div className="kc-img" style={{ backgroundImage: cardImg ? `url('${cardImg}')` : undefined }} />
                <div className="kc-b">
                  <div className="kc-t">{cardTitle}</div>
                  <div className="kc-s">{desc}</div>
                </div>
                <div className="kc-cta">
                  <span>초대장 보기</span>
                  <span className="a">→</span>
                </div>
              </div>
            </div>
          )}

          {plat === "qr" && (
            <div className="qr-block">
              <div>
                <div className="qr-img">
                  <QrCode value={shareUrl} className="qr-svg" />
                  <div className="qr-mid">
                    <Icon name="moi-mark" viewBox="0 0 48 48" />
                  </div>
                </div>
                <div className="qr-cap">스캔해서 초대장 열기</div>
                <div className="qr-url">{displayHost}/i/{slug}</div>
                <button type="button" className="qr-dl" onClick={saveQrPng}>
                  <Icon name="ic-qr" /> PNG로 저장
                </button>
              </div>
            </div>
          )}

          {plat !== "qr" && (
            <div style={{ marginTop: 16 }}>
              <label className="insp-field">
                <span className="insp-label">공유 제목</span>
                <input className="insp-input" maxLength={60} value={invitation.share?.title ?? ""} placeholder={auto.title} onChange={(e) => onShareChange({ ...invitation.share, title: e.target.value })} />
              </label>
              <label className="insp-field">
                <span className="insp-label">공유 설명</span>
                <input className="insp-input" maxLength={100} value={invitation.share?.description ?? ""} placeholder={auto.description} onChange={(e) => onShareChange({ ...invitation.share, description: e.target.value })} />
              </label>
              <div className="insp-field">
                <span className="insp-label">공유 사진</span>
                <PhotoUpload onUploaded={(image) => onShareChange({ ...invitation.share, image })} label={invitation.share?.image ? "다른 사진으로 바꾸기" : "+ 다른 사진 올리기"} />
                {invitation.share?.image && (
                  <button type="button" className="insp-add" onClick={() => onShareChange({ ...invitation.share, image: undefined })}>표지 사진 쓰기</button>
                )}
              </div>
              <p style={{ fontSize: 11, color: "var(--fg-3)", lineHeight: 1.6 }}>비워 두면 자동으로 채워요. 바꾼 뒤에는 발행해야 링크에 반영돼요.</p>
            </div>
          )}

          <div className="pub-note">
            <div className="pub-note-inner">
              <span className="d" />
              <span>모든 준비가 완료되었어요. 발행 후 언제든 편집 가능해요.</span>
            </div>
          </div>
        </div>

        {/* RIGHT: controls */}
        <div className="pub-right">
          <div className="r-section">
            <div className="r-lbl">Step 1 · Visibility</div>
            <div className="r-title">공개 상태를 선택하세요</div>
            <p className="r-desc" style={{ marginBottom: 14 }}>누구에게 보여줄지 결정할 수 있어요. 편집기에서 다시 발행하면 바꿀 수 있어요.</p>
            <div className="vis-group">
              {VIS.map((v) => (
                <button key={v.id} type="button" className={`vis-item${vis === v.id ? " selected" : ""}`} onClick={() => setVis(v.id)}>
                  <span className="vis-radio" />
                  <span className="vis-info">
                    <span className="vis-name">
                      {v.name} <span className="tag">{v.tag}</span>
                    </span>
                    <span className="vis-desc">{v.desc}</span>
                  </span>
                </button>
              ))}
            </div>
            {vis !== "draft" && (
              <div style={{ marginTop: 14 }}>
                <label className="insp-field">
                  <span className="insp-label">비밀번호 잠금 {locked ? "· 켜져 있음" : "(선택)"}</span>
                  <input
                    className="insp-input"
                    type="text"
                    autoComplete="off"
                    maxLength={LIMITS.passwordMax}
                    value={password}
                    disabled={takeOff}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={locked ? "바꾸려면 새 비밀번호" : `${LIMITS.passwordMin}자 이상`}
                  />
                </label>
                {locked && (
                  <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 32, fontSize: 13 }}>
                    <input type="checkbox" checked={takeOff} onChange={(e) => setTakeOff(e.target.checked)} />
                    잠금 해제 (링크를 아는 누구나 보기)
                  </label>
                )}
                <p className="r-desc">정하면 손님이 이 비밀번호를 넣어야 볼 수 있어요. 링크와 따로 알려 주세요.</p>
              </div>
            )}
          </div>

          <div className="r-section">
            <div className="r-lbl">Step 2 · URL</div>
            <div className="r-title">초대장 링크</div>
            <div className="url-row">
              <div className="u">
                {linked ? (
                  <>{displayHost}/i/<b>{slug}</b></>
                ) : (
                  <span style={{ color: "var(--ink-3)" }}>발행하면 공유 링크가 생성돼요</span>
                )}
              </div>
              <button className={`btn-copy${copied ? " copied" : ""}`} onClick={copy} disabled={!linked}>
                <Icon name="ic-copy" /> {copied ? "복사됨" : "복사"}
              </button>
            </div>
            {linked && <p className="r-desc" style={{ marginTop: 8 }}>고친 내용은 ‘다시 발행’을 눌러야 이 링크에 반영돼요.</p>}
            {linked && (
              <label className="insp-field" style={{ marginTop: 12 }}>
                <span className="insp-label">받는 분 이름 (선택)</span>
                <input className="insp-input" maxLength={20} value={guest} onChange={(e) => setGuest(e.target.value)} placeholder="예: 김서연" />
                <span style={{ display: "block", fontSize: 11, color: "var(--fg-3)", marginTop: 6, lineHeight: 1.6 }}>
                  이름을 넣고 복사하면 그분 이름으로 인사하는 링크가 돼요.
                </span>
              </label>
            )}
          </div>

          <div className="r-section">
            <div className="r-lbl">Step 3 · Share</div>
            <div className="r-title">공유 방법 선택</div>
            <div className="share-grid">
              <button className="share-btn kakao" onClick={shareKakao}>
                <span className="ic"><Icon name="ic-chat" /></span>
                <span>카카오톡<span className="sub-t" style={{ display: "block" }}>KAKAO SDK</span></span>
              </button>
              <button className="share-btn link" onClick={copy}>
                <span className="ic"><Icon name="ic-link" /></span>
                <span>링크 복사<span className="sub-t" style={{ display: "block" }}>CLIPBOARD</span></span>
              </button>
              <button className="share-btn qr" onClick={() => setPlat("qr")}>
                <span className="ic"><Icon name="ic-qr" /></span>
                <span>QR 코드<span className="sub-t" style={{ display: "block" }}>DOWNLOAD PNG</span></span>
              </button>
              <button className="share-btn native" onClick={nativeShare}>
                <span className="ic"><Icon name="ic-share" /></span>
                <span>OS 공유<span className="sub-t" style={{ display: "block" }}>WEB SHARE API</span></span>
              </button>
            </div>
          </div>

          {msg && (
            <div
              role="status"
              style={{
                fontSize: 12,
                fontWeight: 700,
                padding: "10px 12px",
                borderRadius: 10,
                marginBottom: 4,
                color: msg.ok ? "var(--sage-deep)" : "var(--wax-deep)",
                background: msg.ok ? "var(--sage-light)" : "var(--wax-tint)",
              }}
            >
              {msg.text}
            </div>
          )}
          {open && isClosed(invitation) && (
            <section className="pub-examples" aria-labelledby="pub-closed-t">
              <div className="r-title" id="pub-closed-t">행사 날짜가 지났어요</div>
              <p className="r-desc">지금 발행하면 손님에게는 ‘마감된 초대장’으로 보여요. ‘내용’ 탭에서 행사 일시나 자동 마감을 바꿔 주세요.</p>
            </section>
          )}
          {examples?.accounts && (
            <section className="pub-examples" aria-labelledby="pub-acc-t">
              <div className="r-title" id="pub-acc-t">예시 계좌는 빼고 발행해요</div>
              <p className="r-desc">
                계좌번호가 000-0000-0000인 계좌 {examples.accounts.removed}개는 손님에게 보이지 않아요.
                {examples.accounts.gone && " 남는 계좌가 없어 ‘마음 전하기’도 함께 빠져요."} 받으시려면 ‘내용’ 탭에서 계좌번호를 넣어 주세요.
              </p>
            </section>
          )}
          {examples && (examples.left.length > 0 || examples.eventStart || examples.dropped > 0) && (
            <section className="pub-examples" aria-labelledby="pub-examples-t">
              <div className="r-title" id="pub-examples-t">{examples.left.length > 0 || examples.eventStart ? "아직 예시 그대로인 곳이 있어요" : "손대지 않은 예시는 빼고 발행해요"}</div>
              <p className="r-desc">
                {(examples.left.length > 0 || examples.eventStart) && (
                  <>
                    그대로 발행하면 손님에게 그대로 보여요.
                    {examples.photos > 0 || examples.eventStart ? " 글자는 미리보기의 회색 글씨를 눌러, 사진과 행사 일시는 ‘내용’ 탭에서 바꿀 수 있어요." : " 미리보기의 회색 글씨를 눌러 고칠 수 있어요."}
                  </>
                )}
                {examples.dropped > 0 && ` 손대지 않은 목록 항목 ${examples.dropped}개는 빠져요.`}
                {examples.removed && ` 예시뿐인 ${[...new Set(examples.removed)].map((t) => `‘${metaFor(t).label}’`).join(", ")} 섹션은 통째로 빠져요.`}
              </p>
              <ul>
                {examples.eventStart && (
                  <li>
                    <b>행사 일시</b>
                    <span>{examples.eventStart.replace("T", " ").replaceAll("-", ".")} (템플릿 날짜)</span>
                  </li>
                )}
                {examples.left.map((x) => (
                  <li key={x.secId}>
                    <b>{metaFor(x.type).label}</b>
                    <span>{x.values.join(" · ")}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="pub-foot">
            <Button variant="ghost" style={{ flex: 1 }} onClick={onClose}>{linked ? "닫기" : "에디터로 돌아가기"}</Button>
            <Button variant="wax" style={{ flex: 1.5 }} onClick={publish} disabled={busy}>
              {busy ? "발행 중…" : linked ? "다시 발행" : "발행하기 →"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
