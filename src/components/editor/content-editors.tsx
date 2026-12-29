"use client";

import { useEffect, useRef, useState } from "react";
import { COVER_CROP_ASPECT, COVER_LAYOUTS, GALLERY_LAYOUTS, coverImagePatch, coverPhotosFor, linesToText, plainTitle, textToLines } from "./editor-shared";
import { ImageCropper } from "./image-cropper";
import { AddressSearch } from "@/components/ui/address-search";
import { locationShowsPhoto, photoUrl } from "@/lib/photo";
import { uploadPhoto } from "@/lib/db/upload";
import { CLOSE_CHOICES } from "@/lib/invitation/closing";
import { listMyMediaAction } from "@/lib/invitation/actions";
import { canAddGalleryPhoto, FREE_LIMITS, isPremium } from "@/lib/invitation/entitlements";
import { UpgradeCta } from "@/components/premium/upgrade-cta";
import type {
  AcceptContent,
  AccountContent,
  AttendeesContent,
  ChecklistContent,
  DdayContent,
  GuestbookContent,
  GuestPhotosContent,
  ContactContent,
  VideoContent,
  InterviewContent,
  FamilyContent,
  ProfileContent,
  CostContent,
  CountdownContent,
  CoverContent,
  DateContent,
  DayPlanContent,
  DetailsContent,
  EndingContent,
  GalleryContent,
  GInfoContent,
  Invitation,
  LanesContent,
  ChampionsContent,
  LocationContent,
  MatchInfoContent,
  MenuContent,
  MessageContent,
  NoticeContent,
  QuoteContent,
  RosterContent,
  RouteContent,
  RsvpContent,
  RulesContent,
  ScheduleContent,
  Section,
  SectionType,
  TierChartContent,
  TimelineSectionContent,
  VersusContent,
} from "@/lib/invitation/types";
import { youtubeId } from "@/lib/invitation/video";

/**
 * Per-section content editors, shared by the desktop inspector and the mobile bottom sheet
 * (one source of truth — no drift). Emits `.insp-*` markup, which is styled under `.editor-page`
 * for both layouts. Given the draft + a `patch(id, content)`, it finds each editable section
 * and renders its fields; edits flow straight to the shared draft → live preview.
 */
export function ContentEditors({ draft, patch, selectedId }: { draft: Invitation; patch: (id: string, content: object) => void; selectedId?: string }) {
  // Prefer the currently-selected section of a type over the first of that type, so a *duplicated*
  // section is editable: select it (list/preview) and this type's editor group targets that instance.
  // Falls back to the first of the type when nothing of it is selected (unchanged single-section case).
  const find = <T extends SectionType>(t: T) =>
    (draft.sections.find((s) => s.id === selectedId && s.type === t) ?? draft.sections.find((s) => s.type === t)) as Extract<Section, { type: T }> | undefined;
  const patchScheduleItems = (id: string, items: ScheduleContent["items"]) => patch(id, { items });

  const cover = find("cover");
  const message = find("message");
  const location = find("location");
  const date = find("date");
  const gallery = find("gallery");
  const schedule = find("schedule");
  const rsvp = find("rsvp");
  const ending = find("ending");
  const versus = find("versus");
  const matchInfo = find("matchInfo");
  const countdown = find("countdown");
  const rules = find("rules");
  const accept = find("accept");
  const timeline = find("timeline");
  const checklist = find("checklist");
  const details = find("details");
  const notice = find("notice");
  const transport = find("transport");
  const video = find("video");
  const interview = find("interview");
  const profile = find("profile");
  const family = find("family");
  const contact = find("contact");
  const quote = find("quote");
  const lanes = find("lanes");
  const gInfo = find("gInfo");
  const tierChart = find("tierChart");
  const champions = find("champions");
  const cost = find("cost");
  const route = find("route");
  const roster = find("roster");
  const menu = find("menu");
  const dayPlan = find("dayPlan");
  const account = find("account");
  const dday = find("dday");
  const guestbook = find("guestbook");
  const attendees = find("attendees");
  const guestPhotos = find("guestPhotos");

  return (
    <>
      {cover && (
        <div className="insp-group" data-type="cover">
          <h5>커버</h5>
          <Field label="Eyebrow" value={cover.content.eyebrow} onChange={(v) => patch(cover.id, { eyebrow: v } satisfies Partial<CoverContent>)} />
          {cover.content.names?.map((n, i) => (
            <Field key={i} label={`이름 ${i + 1}`} value={n} onChange={(v) => patch(cover.id, { names: cover.content.names!.map((x, j) => (j === i ? v : x)) })} />
          ))}
          <Field label="날짜 표기" value={cover.content.dateLabel ?? ""} onChange={(v) => patch(cover.id, { dateLabel: v })} />
          {cover.content.badges?.length ? (
            <>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--fg-2, #4a4a5a)", margin: "14px 0 8px" }}>커버 배지 (칩)</div>
              {cover.content.badges.map((b, i) => (
                <Field
                  key={i}
                  label={`배지 ${i + 1}`}
                  value={b.label}
                  onChange={(v) => patch(cover.id, { badges: cover.content.badges!.map((x, j) => (j === i ? { ...x, label: v } : x)) })}
                />
              ))}
            </>
          ) : null}
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--fg-2, #4a4a5a)", margin: "14px 0 8px" }}>커버 레이아웃</div>
          <div className="radio-group">
            {COVER_LAYOUTS.map((l) => (
              <button
                key={l.id}
                className={`radio-btn${(cover.content.layout ?? "theme") === l.id ? " active" : ""}`}
                onClick={() => patch(cover.id, { layout: l.id } satisfies Partial<CoverContent>)}
              >
                {l.label}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--fg-2, #4a4a5a)", margin: "14px 0 8px" }}>커버 사진</div>
          <div className="cover-thumbs">
            {/^https?:\/\//.test(cover.content.image) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover.content.image} alt="" className="cover-thumb active" />
            )}
            {coverPhotosFor(draft.theme).map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p} src={`/assets/photos/${p}.jpg`} alt="" className={`cover-thumb${cover.content.image === p ? " active" : ""}`} onClick={() => patch(cover.id, coverImagePatch(draft.theme, cover.content.layout, p))} />
            ))}
          </div>
          <PhotoUpload onUploaded={(url) => patch(cover.id, coverImagePatch(draft.theme, cover.content.layout, url))} label="+ 커버 사진 업로드" cropAspect={COVER_CROP_ASPECT} />
        </div>
      )}
      {message && (
        <div className="insp-group" data-type="message">
          <h5>초대 문구</h5>
          <Field label="제목" value={plainTitle(message.content.title)} onChange={(v) => patch(message.id, { title: [[v]] } satisfies Partial<MessageContent>)} />
          <Field label="본문" textarea value={linesToText(message.content.body)} onChange={(v) => patch(message.id, { body: textToLines(v) } satisfies Partial<MessageContent>)} />
        </div>
      )}
      {family && (
        <div className="insp-group" data-type="family">
          <h5>혼주</h5>
          <p style={{ fontSize: 11, color: "var(--fg-3)", margin: "0 0 8px", lineHeight: 1.6 }}>부모님 성함을 적은 줄만 보여요. 고인은 성함 앞에 故를 붙여 주세요.</p>
          <Field label="제목 (선택)" value={plainTitle(family.content.title ?? [])} onChange={(v) => patch(family.id, { title: [[v]] } satisfies Partial<FamilyContent>)} />
          {family.content.sides.map((s, i) => {
            const set = (change: Partial<typeof s>) => patch(family.id, { sides: family.content.sides.map((x, j) => (j === i ? { ...x, ...change } : x)) });
            return (
              <div key={i} className="insp-subitem">
                <div className="insp-subitem-head">
                  <span>#{i + 1}</span>
                  <button type="button" onClick={() => patch(family.id, { sides: family.content.sides.filter((_, j) => j !== i) })}>삭제</button>
                </div>
                <Field label="아버지" value={s.father ?? ""} onChange={(father) => set({ father })} />
                <Field label="어머니" value={s.mother ?? ""} onChange={(mother) => set({ mother })} />
                <Field label="관계 (아들·딸·장남·차녀)" value={s.relation ?? ""} onChange={(relation) => set({ relation })} />
                <Field label="이름" value={s.name} onChange={(name) => set({ name })} />
              </div>
            );
          })}
          <button type="button" className="insp-add" onClick={() => patch(family.id, { sides: [...family.content.sides, { father: "", mother: "", relation: "", name: "" }] })}>+ 줄 추가</button>
        </div>
      )}
      {location && (
        <div className="insp-group" data-type="location">
          <h5>장소</h5>
          <Field label="장소명" value={plainTitle(location.content.title)} onChange={(v) => patch(location.id, { title: [[v]] } satisfies Partial<LocationContent>)} />
          <Field label="주소 · 설명" textarea value={linesToText(location.content.body)} onChange={(v) => patch(location.id, { body: textToLines(v) })} />
          <AddressSearch
            className="insp-add"
            label="+ 주소 찾기"
            onSelect={(a) => patch(location.id, { body: textToLines([linesToText(location.content.body).trim(), a].filter(Boolean).join("\n")) })}
          />
          {locationShowsPhoto(draft.theme) && (
            <>
              {location.content.photo && (
                <div className="insp-photos">
                  <div className="insp-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl(location.content.photo)} alt="" />
                    <button type="button" aria-label="장소 사진 삭제" onClick={() => patch(location.id, { photo: undefined } satisfies Partial<LocationContent>)}>
                      ×
                    </button>
                  </div>
                </div>
              )}
              <PhotoUpload onUploaded={(url) => patch(location.id, { photo: url } satisfies Partial<LocationContent>)} label={location.content.photo ? "+ 장소 사진 변경" : "+ 장소 사진 업로드"} />
            </>
          )}
        </div>
      )}
      {date && (
        <div className="insp-group" data-type="date">
          <h5>날짜 · 시간</h5>
          <Field label="Eyebrow" value={date.content.eyebrow} onChange={(v) => patch(date.id, { eyebrow: v } satisfies Partial<DateContent>)} />
          <Field label="제목" value={plainTitle(date.content.title)} onChange={(v) => patch(date.id, { title: [[v]] } satisfies Partial<DateContent>)} />
          {(date.content.countdown || date.content.pill) && (
            <p style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", lineHeight: 1.5 }}>D-day와 남은 시간은 아래 ‘행사 일시’로 계산돼요. 비워두면 표시되지 않아요.</p>
          )}
        </div>
      )}
      {schedule && (
        <div className="insp-group" data-type="schedule">
          <h5>일정</h5>
          <Field label="Eyebrow" value={schedule.content.eyebrow} onChange={(v) => patch(schedule.id, { eyebrow: v } satisfies Partial<ScheduleContent>)} />
          <Field label="제목" value={plainTitle(schedule.content.title)} onChange={(v) => patch(schedule.id, { title: [[v]] } satisfies Partial<ScheduleContent>)} />
          {schedule.content.items.map((it, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>#{i + 1}</span>
                <button type="button" onClick={() => patchScheduleItems(schedule.id, schedule.content.items.filter((_, j) => j !== i))}>삭제</button>
              </div>
              <Field label="시간" value={it.time} onChange={(v) => patchScheduleItems(schedule.id, schedule.content.items.map((x, j) => (j === i ? { ...x, time: v } : x)))} />
              <Field label="제목" value={it.title} onChange={(v) => patchScheduleItems(schedule.id, schedule.content.items.map((x, j) => (j === i ? { ...x, title: v } : x)))} />
              <Field label="설명" value={it.desc} onChange={(v) => patchScheduleItems(schedule.id, schedule.content.items.map((x, j) => (j === i ? { ...x, desc: v } : x)))} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patchScheduleItems(schedule.id, [...schedule.content.items, { time: "", title: "", desc: "" }])}>
            + 일정 추가
          </button>
        </div>
      )}
      {gallery && (
        <div className="insp-group" data-type="gallery">
          <h5>갤러리</h5>
          <Field label="Eyebrow" value={gallery.content.eyebrow} onChange={(v) => patch(gallery.id, { eyebrow: v } satisfies Partial<GalleryContent>)} />
          <Field label="제목" value={plainTitle(gallery.content.title)} onChange={(v) => patch(gallery.id, { title: [[v]] } satisfies Partial<GalleryContent>)} />
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--fg-2, #4a4a5a)", margin: "14px 0 8px" }}>사진 배치</div>
          <div className="radio-group">
            {GALLERY_LAYOUTS.map((l) => {
              const on = (gallery.content.layout ?? "theme") === l.id;
              return (
                <button key={l.id} type="button" className={`radio-btn${on ? " active" : ""}`} aria-pressed={on} onClick={() => patch(gallery.id, { layout: l.id } satisfies Partial<GalleryContent>)}>
                  {l.label}
                </button>
              );
            })}
          </div>
          <div className="insp-photos">
            {gallery.content.images.map((im, i) => (
              <div key={i} className="insp-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl(im.src)} alt="" />
                <button type="button" aria-label="사진 삭제" onClick={() => patch(gallery.id, { images: gallery.content.images.filter((_, j) => j !== i) })}>
                  ×
                </button>
                {i > 0 && (
                  <button type="button" className="mv prev" aria-label={`사진 ${i + 1} 앞으로`} onClick={() => patch(gallery.id, { images: swapped(gallery.content.images, i, i - 1) })}>
                    ‹
                  </button>
                )}
                {i < gallery.content.images.length - 1 && (
                  <button type="button" className="mv next" aria-label={`사진 ${i + 1} 뒤로`} onClick={() => patch(gallery.id, { images: swapped(gallery.content.images, i, i + 1) })}>
                    ›
                  </button>
                )}
              </div>
            ))}
          </div>
          {canAddGalleryPhoto(draft, gallery.content.images.length) ? (
            <PhotoUpload
              label="+ 사진 여러 장 올리기"
              max={isPremium(draft) ? undefined : FREE_LIMITS.galleryPhotos - gallery.content.images.length}
              onUploaded={(url) => patch(gallery.id, { images: [...gallery.content.images, { src: url }] })}
              onUploadedMany={(urls) => patch(gallery.id, { images: [...gallery.content.images, ...urls.map((src) => ({ src }))] })}
            />
          ) : (
            <UpgradeCta compact feature="capacity" title={`갤러리 사진은 무료 ${FREE_LIMITS.galleryPhotos}장까지예요`} />
          )}
        </div>
      )}
      {rsvp && (
        <div className="insp-group" data-type="rsvp">
          <h5>RSVP</h5>
          <Field label="제목" value={plainTitle(rsvp.content.title)} onChange={(v) => patch(rsvp.id, { title: [[v]] } satisfies Partial<RsvpContent>)} />
          <Field label="안내 문구" textarea value={linesToText(rsvp.content.body)} onChange={(v) => patch(rsvp.id, { body: textToLines(v) })} />
          <Field label="응답 옵션 (한 줄에 하나)" textarea value={rsvp.content.options.join("\n")} onChange={(v) => patch(rsvp.id, { options: v.split("\n").filter((o) => o.trim().length > 0) })} />
        </div>
      )}
      {versus && (
        <div className="insp-group" data-type="versus">
          <h5>Versus · 매치업</h5>
          <Field label="홈팀 이름" value={versus.content.home.name} onChange={(v) => patch(versus.id, { home: { ...versus.content.home, name: v } } satisfies Partial<VersusContent>)} />
          <Field label="홈팀 설명" value={versus.content.home.meta} onChange={(v) => patch(versus.id, { home: { ...versus.content.home, meta: v } })} />
          <Field label="원정팀 이름" value={versus.content.away.name} onChange={(v) => patch(versus.id, { away: { ...versus.content.away, name: v } } satisfies Partial<VersusContent>)} />
          <Field label="원정팀 설명" value={versus.content.away.meta} onChange={(v) => patch(versus.id, { away: { ...versus.content.away, meta: v } })} />
        </div>
      )}
      {matchInfo && (
        <div className="insp-group" data-type="matchInfo">
          <h5>경기 정보</h5>
          <Field label="제목" value={matchInfo.content.title} onChange={(v) => patch(matchInfo.id, { title: v } satisfies Partial<MatchInfoContent>)} />
          {matchInfo.content.cells.map((c, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>{c.k || `#${i + 1}`}</span>
                <button type="button" onClick={() => patch(matchInfo.id, { cells: matchInfo.content.cells.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="항목" value={c.k} onChange={(v) => patch(matchInfo.id, { cells: matchInfo.content.cells.map((x, j) => (j === i ? { ...x, k: v } : x)) })} />
              {/* Value collapses its rich runs (t/unit) to one run on edit — fine-grained unit styling stays available via inline preview edit. */}
              <Field label="값" value={c.v.map((p) => p.t).join("")} onChange={(v) => patch(matchInfo.id, { cells: matchInfo.content.cells.map((x, j) => (j === i ? { ...x, v: [{ t: v }] } : x)) })} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(matchInfo.id, { cells: [...matchInfo.content.cells, { k: "", v: [{ t: "" }] }] })}>+ 항목 추가</button>
        </div>
      )}
      {countdown && (
        <div className="insp-group" data-type="countdown">
          <h5>카운트다운</h5>
          <div style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", marginBottom: 8, lineHeight: 1.5 }}>
            남은 시간은 “내용” 탭 하단의 <b>행사 일시</b>를 기준으로 자동 계산돼요. 여기선 단위 라벨만 바꿔요.
          </div>
          {countdown.content.cells.map((c, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>{c.l || `#${i + 1}`}</span>
              </div>
              <Field label="단위 라벨" value={c.l} onChange={(v) => patch(countdown.id, { cells: countdown.content.cells.map((x, j) => (j === i ? { ...x, l: v } : x)) } satisfies Partial<CountdownContent>)} />
            </div>
          ))}
        </div>
      )}
      {rules && (
        <div className="insp-group" data-type="rules">
          <h5>규칙</h5>
          <Field label="제목" value={rules.content.title} onChange={(v) => patch(rules.id, { title: v } satisfies Partial<RulesContent>)} />
          {rules.content.rules.map((r, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>#{i + 1}</span>
                <button type="button" onClick={() => patch(rules.id, { rules: rules.content.rules.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="항목" value={r.t} onChange={(v) => patch(rules.id, { rules: rules.content.rules.map((x, j) => (j === i ? { ...x, t: v } : x)) })} />
              <Field label="설명" value={r.d} onChange={(v) => patch(rules.id, { rules: rules.content.rules.map((x, j) => (j === i ? { ...x, d: v } : x)) })} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(rules.id, { rules: [...rules.content.rules, { t: "", d: "" }] })}>+ 규칙 추가</button>
        </div>
      )}
      {account && (
        <div className="insp-group" data-type="account">
          <h5>마음 전하기</h5>
          <p style={{ fontSize: 11, color: "var(--fg-3)", margin: "0 0 8px", lineHeight: 1.6 }}>계좌번호가 000-0000-0000인 예시 계좌는 발행할 때 빠져요.</p>
          <Field label="Eyebrow" value={account.content.eyebrow ?? ""} onChange={(v) => patch(account.id, { eyebrow: v } satisfies Partial<AccountContent>)} />
          <Field label="제목" value={plainTitle(account.content.title ?? [[""]])} onChange={(v) => patch(account.id, { title: [[v]] } satisfies Partial<AccountContent>)} />
          <Field label="안내 문구" textarea value={account.content.note ?? ""} onChange={(v) => patch(account.id, { note: v } satisfies Partial<AccountContent>)} />
          {account.content.accounts.map((a, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>#{i + 1}</span>
                <button type="button" onClick={() => patch(account.id, { accounts: account.content.accounts.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="구분 (선택)" value={a.side ?? ""} onChange={(v) => patch(account.id, { accounts: account.content.accounts.map((x, j) => (j === i ? { ...x, side: v } : x)) })} />
              <Field label="은행" value={a.bank} onChange={(v) => patch(account.id, { accounts: account.content.accounts.map((x, j) => (j === i ? { ...x, bank: v } : x)) })} />
              <Field label="계좌번호" value={a.number} onChange={(v) => patch(account.id, { accounts: account.content.accounts.map((x, j) => (j === i ? { ...x, number: v } : x)) })} />
              <Field label="예금주" value={a.holder} onChange={(v) => patch(account.id, { accounts: account.content.accounts.map((x, j) => (j === i ? { ...x, holder: v } : x)) })} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(account.id, { accounts: [...account.content.accounts, { side: "", bank: "", number: "", holder: "" }] })}>+ 계좌 추가</button>
        </div>
      )}
      {contact && (
        <div className="insp-group" data-type="contact">
          <h5>연락하기</h5>
          <Field label="Eyebrow" value={contact.content.eyebrow ?? ""} onChange={(v) => patch(contact.id, { eyebrow: v } satisfies Partial<ContactContent>)} />
          <Field label="제목" value={plainTitle(contact.content.title ?? [[""]])} onChange={(v) => patch(contact.id, { title: [[v]] } satisfies Partial<ContactContent>)} />
          <Field label="안내 문구" textarea value={contact.content.note ?? ""} onChange={(v) => patch(contact.id, { note: v } satisfies Partial<ContactContent>)} />
          {contact.content.people.map((p, i) => {
            const set = (change: Partial<typeof p>) => patch(contact.id, { people: contact.content.people.map((x, j) => (j === i ? { ...x, ...change } : x)) });
            return (
              <div key={i} className="insp-subitem">
                <div className="insp-subitem-head">
                  <span>#{i + 1}</span>
                  <button type="button" onClick={() => patch(contact.id, { people: contact.content.people.filter((_, j) => j !== i) })}>삭제</button>
                </div>
                <Field label="구분 (선택)" value={p.side ?? ""} onChange={(side) => set({ side })} />
                <Field label="이름" value={p.name} onChange={(name) => set({ name })} />
                <Field label="전화번호" value={p.phone} onChange={(phone) => set({ phone })} />
              </div>
            );
          })}
          <button type="button" className="insp-add" onClick={() => patch(contact.id, { people: [...contact.content.people, { side: "", name: "", phone: "" }] })}>+ 연락처 추가</button>
          <div style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", marginTop: 6, lineHeight: 1.5 }}>
            넣은 전화번호는 <b>초대장 링크를 가진 누구나</b> 볼 수 있어요. 번호가 빈 사람은 초대장에 보이지 않아요.
          </div>
        </div>
      )}
      {dday && (
        <div className="insp-group" data-type="dday">
          <h5>D-Day 카운트다운</h5>
          <Field label="Eyebrow" value={dday.content.eyebrow ?? ""} onChange={(v) => patch(dday.id, { eyebrow: v } satisfies Partial<DdayContent>)} />
          <Field label="제목" value={plainTitle(dday.content.title ?? [[""]])} onChange={(v) => patch(dday.id, { title: [[v]] } satisfies Partial<DdayContent>)} />
          <div style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", marginTop: 6, lineHeight: 1.5 }}>
            카운트다운은 “내용” 탭 하단의 <b>행사 일시</b>를 기준으로 자동 계산돼요. 행사 일시를 설정해 주세요.
          </div>
        </div>
      )}
      {guestbook && (
        <div className="insp-group" data-type="guestbook">
          <h5>방명록</h5>
          <Field label="Eyebrow" value={guestbook.content.eyebrow ?? ""} onChange={(v) => patch(guestbook.id, { eyebrow: v } satisfies Partial<GuestbookContent>)} />
          <Field label="제목" value={plainTitle(guestbook.content.title ?? [[""]])} onChange={(v) => patch(guestbook.id, { title: [[v]] } satisfies Partial<GuestbookContent>)} />
          <Field label="안내 문구" textarea value={guestbook.content.note ?? ""} onChange={(v) => patch(guestbook.id, { note: v } satisfies Partial<GuestbookContent>)} />
          <div style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", marginTop: 6, lineHeight: 1.5 }}>
            방문객이 남긴 축하 메시지는 발행된 초대장에서 자동으로 모여 표시돼요. (백엔드·마이그레이션 필요)
          </div>
        </div>
      )}
      {attendees && (
        <div className="insp-group" data-type="attendees">
          <h5>참석자 명단</h5>
          <Field label="Eyebrow" value={attendees.content.eyebrow ?? ""} onChange={(v) => patch(attendees.id, { eyebrow: v } satisfies Partial<AttendeesContent>)} />
          <Field label="제목" value={plainTitle(attendees.content.title ?? [[""]])} onChange={(v) => patch(attendees.id, { title: [[v]] } satisfies Partial<AttendeesContent>)} />
          <Field label="안내 문구" textarea value={attendees.content.note ?? ""} onChange={(v) => patch(attendees.id, { note: v } satisfies Partial<AttendeesContent>)} />
          <div style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", marginTop: 6, lineHeight: 1.5 }}>
            ‘참석’으로 응답한 사람들의 이름이 발행된 초대장에 실시간으로 채워져요. 로그인한 방문객은 계정 이름으로 표시돼요. (백엔드·마이그레이션 필요)
          </div>
        </div>
      )}
      {guestPhotos && (
        <div className="insp-group" data-type="guestPhotos">
          <h5>하객 사진</h5>
          <Field label="Eyebrow" value={guestPhotos.content.eyebrow ?? ""} onChange={(v) => patch(guestPhotos.id, { eyebrow: v } satisfies Partial<GuestPhotosContent>)} />
          <Field label="제목" value={plainTitle(guestPhotos.content.title ?? [[""]])} onChange={(v) => patch(guestPhotos.id, { title: [[v]] } satisfies Partial<GuestPhotosContent>)} />
          <Field label="안내 문구" textarea value={guestPhotos.content.note ?? ""} onChange={(v) => patch(guestPhotos.id, { note: v } satisfies Partial<GuestPhotosContent>)} />
          <div style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", marginTop: 6, lineHeight: 1.5 }}>
            하객이 보낸 사진은 <b>나만</b> 볼 수 있고 ‘응답 보기’ 화면에 모여요 (100장까지). 초대장이 마감되면 더 받지 않으니, 행사 뒤에도 받으려면 ‘초대장 자동 마감’을 늦춰 주세요.
          </div>
        </div>
      )}
      {accept && (
        <div className="insp-group" data-type="accept">
          <h5>참석 응답 · CTA</h5>
          <Field label="제목" value={plainTitle(accept.content.title)} onChange={(v) => patch(accept.id, { title: [[v]] } satisfies Partial<AcceptContent>)} />
          <Field label="안내" value={accept.content.sub} onChange={(v) => patch(accept.id, { sub: v })} />
          <Field label="수락 버튼" value={accept.content.accept} onChange={(v) => patch(accept.id, { accept: v })} />
          <Field label="거절 버튼" value={accept.content.decline} onChange={(v) => patch(accept.id, { decline: v })} />
        </div>
      )}
      {timeline && (
        <div className="insp-group" data-type="timeline">
          <h5>Timeline · 진행 순서</h5>
          <Field label="Eyebrow" value={timeline.content.eyebrow} onChange={(v) => patch(timeline.id, { eyebrow: v } satisfies Partial<TimelineSectionContent>)} />
          <Field label="제목" value={plainTitle(timeline.content.title)} onChange={(v) => patch(timeline.id, { title: [[v]] } satisfies Partial<TimelineSectionContent>)} />
          {timeline.content.items.map((it, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>#{i + 1}</span>
                <button type="button" onClick={() => patch(timeline.id, { items: timeline.content.items.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="시간" value={it.time} onChange={(v) => patch(timeline.id, { items: timeline.content.items.map((x, j) => (j === i ? { ...x, time: v } : x)) })} />
              <Field label="제목" value={it.title} onChange={(v) => patch(timeline.id, { items: timeline.content.items.map((x, j) => (j === i ? { ...x, title: v } : x)) })} />
              <Field label="설명" value={it.desc} onChange={(v) => patch(timeline.id, { items: timeline.content.items.map((x, j) => (j === i ? { ...x, desc: v } : x)) })} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(timeline.id, { items: [...timeline.content.items, { time: "", title: "", desc: "" }] })}>+ 항목 추가</button>
        </div>
      )}
      {checklist && (
        <div className="insp-group" data-type="checklist">
          <h5>Checklist · 준비물</h5>
          <Field label="Eyebrow" value={checklist.content.eyebrow} onChange={(v) => patch(checklist.id, { eyebrow: v } satisfies Partial<ChecklistContent>)} />
          <Field label="제목" value={plainTitle(checklist.content.title)} onChange={(v) => patch(checklist.id, { title: [[v]] } satisfies Partial<ChecklistContent>)} />
          {checklist.content.items.map((it, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>#{i + 1}</span>
                <button type="button" onClick={() => patch(checklist.id, { items: checklist.content.items.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="항목" value={it.text} onChange={(v) => patch(checklist.id, { items: checklist.content.items.map((x, j) => (j === i ? { ...x, text: v } : x)) })} />
              <Field label="담당" value={it.owner} onChange={(v) => patch(checklist.id, { items: checklist.content.items.map((x, j) => (j === i ? { ...x, owner: v } : x)) })} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(checklist.id, { items: [...checklist.content.items, { text: "", owner: "" }] })}>+ 항목 추가</button>
        </div>
      )}
      {details && (
        <div className="insp-group" data-type="details">
          <h5>Details · 정보</h5>
          <Field label="Eyebrow" value={details.content.eyebrow} onChange={(v) => patch(details.id, { eyebrow: v } satisfies Partial<DetailsContent>)} />
          <Field label="제목" value={plainTitle(details.content.title)} onChange={(v) => patch(details.id, { title: [[v]] } satisfies Partial<DetailsContent>)} />
          {details.content.info.map((kv, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>{kv.k || `#${i + 1}`}</span>
                <button type="button" onClick={() => patch(details.id, { info: details.content.info.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="항목" value={kv.k} onChange={(v) => patch(details.id, { info: details.content.info.map((x, j) => (j === i ? { ...x, k: v } : x)) })} />
              <Field label="값" value={kv.v} onChange={(v) => patch(details.id, { info: details.content.info.map((x, j) => (j === i ? { ...x, v } : x)) })} />
              <Field label="단위 (선택)" value={kv.u ?? ""} onChange={(v) => patch(details.id, { info: details.content.info.map((x, j) => (j === i ? { ...x, u: v } : x)) })} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(details.id, { info: [...details.content.info, { k: "", v: "", u: "" }] })}>+ 항목 추가</button>
        </div>
      )}
      {interview && (
        <div className="insp-group" data-type="interview">
          <h5>인터뷰</h5>
          <Field label="Eyebrow" value={interview.content.eyebrow ?? ""} onChange={(v) => patch(interview.id, { eyebrow: v } satisfies Partial<InterviewContent>)} />
          <Field label="제목" value={plainTitle(interview.content.title ?? [[""]])} onChange={(v) => patch(interview.id, { title: [[v]] } satisfies Partial<InterviewContent>)} />
          {interview.content.items.map((x, i) => {
            const set = (change: Partial<typeof x>) => patch(interview.id, { items: interview.content.items.map((y, j) => (j === i ? { ...y, ...change } : y)) });
            return (
              <div key={i} className="insp-subitem">
                <div className="insp-subitem-head">
                  <span>#{i + 1}</span>
                  <button type="button" onClick={() => patch(interview.id, { items: interview.content.items.filter((_, j) => j !== i) })}>삭제</button>
                </div>
                <Field label="질문" value={x.q} onChange={(q) => set({ q })} />
                <Field label="답" textarea value={x.a} onChange={(a) => set({ a })} />
              </div>
            );
          })}
          <button type="button" className="insp-add" onClick={() => patch(interview.id, { items: [...interview.content.items, { q: "", a: "" }] })}>+ 질문 추가</button>
        </div>
      )}
      {profile && (
        <div className="insp-group" data-type="profile">
          <h5>소개</h5>
          <Field label="Eyebrow" value={profile.content.eyebrow ?? ""} onChange={(v) => patch(profile.id, { eyebrow: v } satisfies Partial<ProfileContent>)} />
          <Field label="제목" value={plainTitle(profile.content.title ?? [[""]])} onChange={(v) => patch(profile.id, { title: [[v]] } satisfies Partial<ProfileContent>)} />
          <label className="insp-field">
            <span className="insp-label">처음 만난 날 (선택)</span>
            <input className="insp-input" type="date" value={profile.content.since ?? ""} onChange={(e) => patch(profile.id, { since: e.target.value } satisfies Partial<ProfileContent>)} />
          </label>
          {profile.content.people.map((p, i) => {
            const set = (change: Partial<typeof p>) => patch(profile.id, { people: profile.content.people.map((x, j) => (j === i ? { ...x, ...change } : x)) });
            return (
              <div key={i} className="insp-subitem">
                <div className="insp-subitem-head">
                  <span>#{i + 1}</span>
                  <button type="button" onClick={() => patch(profile.id, { people: profile.content.people.filter((_, j) => j !== i) })}>삭제</button>
                </div>
                <Field label="구분 (선택)" value={p.role ?? ""} onChange={(role) => set({ role })} />
                <Field label="이름" value={p.name} onChange={(name) => set({ name })} />
                <Field label="소개 글" textarea value={p.intro ?? ""} onChange={(intro) => set({ intro })} />
                <PhotoUpload onUploaded={(photo) => set({ photo })} label={p.photo ? "사진 바꾸기" : "+ 사진 올리기"} cropAspect={1} showLibrary={false} />
                {p.photo && <button type="button" className="insp-add" onClick={() => set({ photo: undefined })}>사진 빼기</button>}
              </div>
            );
          })}
          <button type="button" className="insp-add" onClick={() => patch(profile.id, { people: [...profile.content.people, { role: "", name: "", intro: "" }] })}>+ 사람 추가</button>
        </div>
      )}
      {video && (
        <div className="insp-group" data-type="video">
          <h5>영상 · 유튜브</h5>
          <Field label="Eyebrow" value={video.content.eyebrow ?? ""} onChange={(v) => patch(video.id, { eyebrow: v } satisfies Partial<VideoContent>)} />
          <Field label="제목" value={plainTitle(video.content.title ?? [])} onChange={(v) => patch(video.id, { title: [[v]] } satisfies Partial<VideoContent>)} />
          <Field label="유튜브 주소" value={video.content.url} onChange={(url) => patch(video.id, { url } satisfies Partial<VideoContent>)} />
          <p role="status" style={{ fontSize: 11, color: "var(--fg-3)", marginTop: 8, lineHeight: 1.6 }}>
            {video.content.url.trim() && !youtubeId(video.content.url)
              ? "유튜브 영상 주소가 아니에요. 영상의 ‘공유’에서 복사한 주소를 넣어 주세요."
              : "유튜브에 올린 영상의 주소를 붙여 넣으세요. ‘일부 공개’ 영상도 돼요."}
          </p>
        </div>
      )}
      {[notice, transport].map((notice) => notice && (
        <div className="insp-group" key={notice.type} data-type={notice.type}>
          <h5>{notice.type === "transport" ? "교통 · 주차 안내" : "Notice · 안내"}</h5>
          <Field label="Eyebrow" value={notice.content.eyebrow} onChange={(v) => patch(notice.id, { eyebrow: v } satisfies Partial<NoticeContent>)} />
          <Field label="제목" value={plainTitle(notice.content.title)} onChange={(v) => patch(notice.id, { title: [[v]] } satisfies Partial<NoticeContent>)} />
          {notice.content.items.map((it, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>#{i + 1}</span>
                <button type="button" onClick={() => patch(notice.id, { items: notice.content.items.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="항목" value={it.t} onChange={(v) => patch(notice.id, { items: notice.content.items.map((x, j) => (j === i ? { ...x, t: v } : x)) })} />
              <Field label="설명" value={it.d} onChange={(v) => patch(notice.id, { items: notice.content.items.map((x, j) => (j === i ? { ...x, d: v } : x)) })} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(notice.id, { items: [...notice.content.items, { icon: "ic-info", tone: "ink", t: "", d: "" }] })}>+ 항목 추가</button>
        </div>
      ))}
      {quote && (
        <div className="insp-group" data-type="quote">
          <h5>Quote · 인용</h5>
          <Field label="문구" textarea value={linesToText(quote.content.text)} onChange={(v) => patch(quote.id, { text: textToLines(v) } satisfies Partial<QuoteContent>)} />
        </div>
      )}
      {lanes && (
        <div className="insp-group" data-type="lanes">
          <h5>Lanes · 라인업</h5>
          <Field label="Eyebrow" value={lanes.content.eyebrow} onChange={(v) => patch(lanes.id, { eyebrow: v } satisfies Partial<LanesContent>)} />
          <Field label="제목" value={plainTitle(lanes.content.title)} onChange={(v) => patch(lanes.id, { title: [[v]] } satisfies Partial<LanesContent>)} />
          {lanes.content.players.map((p, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>{p.laneLabel || `#${i + 1}`}</span>
              </div>
              <Field label="이름" value={p.name} onChange={(v) => patch(lanes.id, { players: lanes.content.players.map((x, j) => (j === i ? { ...x, name: v } : x)) })} />
              <Field label="소환사명" value={p.summoner} onChange={(v) => patch(lanes.id, { players: lanes.content.players.map((x, j) => (j === i ? { ...x, summoner: v } : x)) })} />
              <Field label="티어" value={p.tier} onChange={(v) => patch(lanes.id, { players: lanes.content.players.map((x, j) => (j === i ? { ...x, tier: v } : x)) })} />
            </div>
          ))}
        </div>
      )}
      {gInfo && (
        <div className="insp-group" data-type="gInfo">
          <h5>매치 정보</h5>
          <Field label="Eyebrow" value={gInfo.content.eyebrow} onChange={(v) => patch(gInfo.id, { eyebrow: v } satisfies Partial<GInfoContent>)} />
          <Field label="제목" value={plainTitle(gInfo.content.title)} onChange={(v) => patch(gInfo.id, { title: [[v]] } satisfies Partial<GInfoContent>)} />
          {gInfo.content.cells.map((c, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>{c.k || `#${i + 1}`}</span>
                <button type="button" onClick={() => patch(gInfo.id, { cells: gInfo.content.cells.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="항목" value={c.k} onChange={(v) => patch(gInfo.id, { cells: gInfo.content.cells.map((x, j) => (j === i ? { ...x, k: v } : x)) })} />
              <Field label="값" value={c.v} onChange={(v) => patch(gInfo.id, { cells: gInfo.content.cells.map((x, j) => (j === i ? { ...x, v } : x)) })} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(gInfo.id, { cells: [...gInfo.content.cells, { k: "", v: "" }] })}>+ 항목 추가</button>
        </div>
      )}
      {tierChart && (
        <div className="insp-group" data-type="tierChart">
          <h5>티어 분포</h5>
          <Field label="Eyebrow" value={tierChart.content.eyebrow} onChange={(v) => patch(tierChart.id, { eyebrow: v } satisfies Partial<TierChartContent>)} />
          <Field label="제목" value={plainTitle(tierChart.content.title)} onChange={(v) => patch(tierChart.id, { title: [[v]] } satisfies Partial<TierChartContent>)} />
          {tierChart.content.cols.map((c, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>{c.t}</span>
              </div>
              <Field label="라벨" value={c.t} onChange={(v) => patch(tierChart.id, { cols: tierChart.content.cols.map((x, j) => (j === i ? { ...x, t: v } : x)) })} />
              <Field label="인원" value={c.n} onChange={(v) => patch(tierChart.id, { cols: tierChart.content.cols.map((x, j) => (j === i ? { ...x, n: v } : x)) })} />
            </div>
          ))}
        </div>
      )}
      {champions && (
        <div className="insp-group" data-type="champions">
          <h5>챔피언</h5>
          <Field label="Eyebrow" value={champions.content.eyebrow} onChange={(v) => patch(champions.id, { eyebrow: v } satisfies Partial<ChampionsContent>)} />
          <Field label="제목" value={plainTitle(champions.content.title)} onChange={(v) => patch(champions.id, { title: [[v]] } satisfies Partial<ChampionsContent>)} />
          {champions.content.items.map((it, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>{it.lane || `#${i + 1}`}</span>
                <button type="button" onClick={() => patch(champions.id, { items: champions.content.items.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="아이콘 (이모지)" value={it.icon} onChange={(v) => patch(champions.id, { items: champions.content.items.map((x, j) => (j === i ? { ...x, icon: v } : x)) })} />
              <Field label="라인 · 이름" value={it.lane} onChange={(v) => patch(champions.id, { items: champions.content.items.map((x, j) => (j === i ? { ...x, lane: v } : x)) })} />
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--fg-2, #4a4a5a)", marginTop: 4, cursor: "pointer" }}>
                <input type="checkbox" checked={!!it.picked} onChange={(e) => patch(champions.id, { items: champions.content.items.map((x, j) => (j === i ? { ...x, picked: e.target.checked } : x)) })} />
                주력 픽 강조
              </label>
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(champions.id, { items: [...champions.content.items, { icon: "", lane: "", picked: false }] })}>+ 챔피언 추가</button>
        </div>
      )}
      {cost && (
        <div className="insp-group" data-type="cost">
          <h5>Cost · 비용</h5>
          <Field label="Eyebrow" value={cost.content.eyebrow} onChange={(v) => patch(cost.id, { eyebrow: v } satisfies Partial<CostContent>)} />
          <Field label="제목" value={plainTitle(cost.content.title)} onChange={(v) => patch(cost.id, { title: [[v]] } satisfies Partial<CostContent>)} />
          <Field label="합계" value={cost.content.total} onChange={(v) => patch(cost.id, { total: v } satisfies Partial<CostContent>)} />
          <Field label="분담 설명" value={plainTitle([cost.content.split])} onChange={(v) => patch(cost.id, { split: v } satisfies Partial<CostContent>)} />
        </div>
      )}
      {route && (
        <div className="insp-group" data-type="route">
          <h5>Route · 이동 경로</h5>
          <Field label="Eyebrow" value={route.content.eyebrow} onChange={(v) => patch(route.id, { eyebrow: v } satisfies Partial<RouteContent>)} />
          <Field label="제목" value={plainTitle(route.content.title)} onChange={(v) => patch(route.id, { title: [[v]] } satisfies Partial<RouteContent>)} />
          {route.content.stops.map((s, i) => (
            <div key={i} className="insp-subitem">
              <div className="insp-subitem-head">
                <span>#{i + 1}</span>
                <button type="button" onClick={() => patch(route.id, { stops: route.content.stops.filter((_, j) => j !== i) })}>삭제</button>
              </div>
              <Field label="장소" value={s.title} onChange={(v) => patch(route.id, { stops: route.content.stops.map((x, j) => (j === i ? { ...x, title: v } : x)) })} />
              <Field label="설명" value={s.meta} onChange={(v) => patch(route.id, { stops: route.content.stops.map((x, j) => (j === i ? { ...x, meta: v } : x)) })} />
              <Field label="시간" value={s.time} onChange={(v) => patch(route.id, { stops: route.content.stops.map((x, j) => (j === i ? { ...x, time: v } : x)) })} />
            </div>
          ))}
          <button type="button" className="insp-add" onClick={() => patch(route.id, { stops: [...route.content.stops, { icon: "ic-pin", title: "", meta: "", time: "" }] })}>+ 경유지 추가</button>
        </div>
      )}
      {roster && (
        <div className="insp-group" data-type="roster">
          <h5>Roster · 명단</h5>
          {roster.content.groups.map((grp, gi) => (
            <div key={gi}>
              <Field
                label={`그룹 ${gi + 1} 이름`}
                value={grp.title}
                onChange={(v) => patch(roster.id, { groups: roster.content.groups.map((g, j) => (j === gi ? { ...g, title: v } : g)) } satisfies Partial<RosterContent>)}
              />
              {grp.players.map((p, pi) => (
                <div key={pi} className="insp-subitem">
                  <div className="insp-subitem-head">
                    <span>#{pi + 1}</span>
                    <button type="button" onClick={() => patch(roster.id, { groups: roster.content.groups.map((g, j) => (j === gi ? { ...g, players: g.players.filter((_, k) => k !== pi) } : g)) })}>삭제</button>
                  </div>
                  <Field label="이름" value={p.name} onChange={(v) => patch(roster.id, { groups: roster.content.groups.map((g, j) => (j === gi ? { ...g, players: g.players.map((x, k) => (k === pi ? { ...x, name: v } : x)) } : g)) })} />
                  <Field label="역할" value={p.role} onChange={(v) => patch(roster.id, { groups: roster.content.groups.map((g, j) => (j === gi ? { ...g, players: g.players.map((x, k) => (k === pi ? { ...x, role: v } : x)) } : g)) })} />
                </div>
              ))}
              <button type="button" className="insp-add" onClick={() => patch(roster.id, { groups: roster.content.groups.map((g, j) => (j === gi ? { ...g, players: [...g.players, { num: String(g.players.length + 1), name: "", role: "" }] } : g)) })}>+ 인원 추가</button>
            </div>
          ))}
        </div>
      )}
      {menu && (
        <div className="insp-group" data-type="menu">
          <h5>Menu · 메뉴</h5>
          <Field label="Eyebrow" value={menu.content.eyebrow} onChange={(v) => patch(menu.id, { eyebrow: v } satisfies Partial<MenuContent>)} />
          <Field label="제목" value={plainTitle(menu.content.title)} onChange={(v) => patch(menu.id, { title: [[v]] } satisfies Partial<MenuContent>)} />
          {menu.content.cards.map((card, ci) => (
            <div key={ci}>
              <Field label={`카드 ${ci + 1} 제목`} value={card.heading} onChange={(v) => patch(menu.id, { cards: menu.content.cards.map((c, j) => (j === ci ? { ...c, heading: v } : c)) })} />
              {card.items.map((it, ii) => (
                <div key={ii} className="insp-subitem">
                  <div className="insp-subitem-head">
                    <span>#{ii + 1}</span>
                    <button type="button" onClick={() => patch(menu.id, { cards: menu.content.cards.map((c, j) => (j === ci ? { ...c, items: c.items.filter((_, k) => k !== ii) } : c)) })}>삭제</button>
                  </div>
                  <Field label="메뉴명" value={it.name} onChange={(v) => patch(menu.id, { cards: menu.content.cards.map((c, j) => (j === ci ? { ...c, items: c.items.map((x, k) => (k === ii ? { ...x, name: v } : x)) } : c)) })} />
                  <Field label="설명" value={it.meta} onChange={(v) => patch(menu.id, { cards: menu.content.cards.map((c, j) => (j === ci ? { ...c, items: c.items.map((x, k) => (k === ii ? { ...x, meta: v } : x)) } : c)) })} />
                </div>
              ))}
              <button type="button" className="insp-add" onClick={() => patch(menu.id, { cards: menu.content.cards.map((c, j) => (j === ci ? { ...c, items: [...c.items, { name: "", meta: "" }] } : c)) })}>+ 메뉴 추가</button>
            </div>
          ))}
        </div>
      )}
      {dayPlan && (
        <div className="insp-group" data-type="dayPlan">
          <h5>Day Plan · 일별 일정</h5>
          <Field label="Eyebrow" value={dayPlan.content.eyebrow} onChange={(v) => patch(dayPlan.id, { eyebrow: v } satisfies Partial<DayPlanContent>)} />
          <Field label="제목" value={plainTitle(dayPlan.content.title)} onChange={(v) => patch(dayPlan.id, { title: [[v]] } satisfies Partial<DayPlanContent>)} />
          {dayPlan.content.days.map((day, di) => (
            <div key={di}>
              <Field label={`일자 ${di + 1} 라벨`} value={day.label} onChange={(v) => patch(dayPlan.id, { days: dayPlan.content.days.map((d, j) => (j === di ? { ...d, label: v } : d)) })} />
              <Field label={`일자 ${di + 1} 영문`} value={day.en} onChange={(v) => patch(dayPlan.id, { days: dayPlan.content.days.map((d, j) => (j === di ? { ...d, en: v } : d)) })} />
              {day.items.map((it, ii) => (
                <div key={ii} className="insp-subitem">
                  <div className="insp-subitem-head">
                    <span>#{ii + 1}</span>
                    <button type="button" onClick={() => patch(dayPlan.id, { days: dayPlan.content.days.map((d, j) => (j === di ? { ...d, items: d.items.filter((_, k) => k !== ii) } : d)) })}>삭제</button>
                  </div>
                  <Field label="시간" value={it.time} onChange={(v) => patch(dayPlan.id, { days: dayPlan.content.days.map((d, j) => (j === di ? { ...d, items: d.items.map((x, k) => (k === ii ? { ...x, time: v } : x)) } : d)) })} />
                  <Field label="제목" value={it.title} onChange={(v) => patch(dayPlan.id, { days: dayPlan.content.days.map((d, j) => (j === di ? { ...d, items: d.items.map((x, k) => (k === ii ? { ...x, title: v } : x)) } : d)) })} />
                  <Field label="설명" value={it.desc} onChange={(v) => patch(dayPlan.id, { days: dayPlan.content.days.map((d, j) => (j === di ? { ...d, items: d.items.map((x, k) => (k === ii ? { ...x, desc: v } : x)) } : d)) })} />
                </div>
              ))}
              <button type="button" className="insp-add" onClick={() => patch(dayPlan.id, { days: dayPlan.content.days.map((d, j) => (j === di ? { ...d, items: [...d.items, { time: "", title: "", desc: "" }] } : d)) })}>+ 항목 추가</button>
            </div>
          ))}
        </div>
      )}
      {ending && (
        <div className="insp-group" data-type="ending">
          <h5>엔딩</h5>
          <Field label="맺음말" value={ending.content.signature ?? ""} onChange={(v) => patch(ending.id, { signature: v } satisfies Partial<EndingContent>)} />
          <Field label="서명 (이름)" value={ending.content.names ?? ""} onChange={(v) => patch(ending.id, { names: v } satisfies Partial<EndingContent>)} />
        </div>
      )}
      {!cover && !message && !location && !date && !gallery && !schedule && !rsvp && !ending && !versus && !matchInfo && !countdown && !rules && !accept && !timeline && !checklist && !details && !notice && !quote && !lanes && !gInfo && !tierChart && !champions && !cost && !route && !roster && !menu && !dayPlan && (
        <div className="insp-group">
          <h5>내용</h5>
          <p style={{ fontSize: 12, color: "var(--fg-3)", lineHeight: 1.6 }}>이 테마의 섹션별 상세 편집은 순차적으로 추가됩니다.</p>
        </div>
      )}
    </>
  );
}

const swapped = <T,>(list: T[], a: number, b: number) => list.map((x, i) => (i === a ? list[b] : i === b ? list[a] : x));

/** When the published page closes to guests. Both editors show it under 행사 일시. */
export function ClosingField({ value, onChange }: { value: Invitation["closeAfterDays"]; onChange: (v: Invitation["closeAfterDays"]) => void }) {
  return (
    <div style={{ marginTop: 14 }}>
      <label className="insp-field">
        <span className="insp-label">초대장 자동 마감</span>
        <select className="insp-input" value={String(value ?? 0)} onChange={(e) => onChange(e.target.value === "never" ? "never" : Number(e.target.value))}>
          {CLOSE_CHOICES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </label>
      <div style={{ fontSize: 11, color: "var(--fg-3, #8a8a99)", marginTop: 6, lineHeight: 1.5 }}>
        마감되면 하객에게는 ‘마감된 초대장’ 화면만 보여요. 내용과 받은 응답은 지워지지 않아요.
      </div>
    </div>
  );
}

function Field({ label, value, onChange, textarea }: { label: string; value: string; onChange: (v: string) => void; textarea?: boolean }) {
  // A real <label> wrapper, so the caption IS the input's accessible name (screen readers announced every
  // inspector field as an unnamed "edit text") — and tapping the caption focuses the field.
  return (
    <label className="insp-field">
      <span className="insp-label">{label}</span>
      {textarea ? (
        <textarea className="insp-input" rows={4} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="insp-input" value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

/** `onUploadedMany` lets the picker take several files (up to `max`), handed over together. */
export function PhotoUpload({
  onUploaded,
  onUploadedMany,
  max = Infinity,
  label,
  showLibrary = true,
  cropAspect,
}: {
  onUploaded: (url: string) => void;
  onUploadedMany?: (urls: string[]) => void;
  max?: number;
  label?: string;
  showLibrary?: boolean;
  cropAspect?: number;
}) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  // an upload finishes renders later: hand the result to the newest callbacks, not the ones it started with
  const done = useRef({ onUploaded, onUploadedMany });
  useEffect(() => {
    done.current = { onUploaded, onUploadedMany };
  });
  const [err, setErr] = useState("");
  const [libOpen, setLibOpen] = useState(false);
  const [lib, setLib] = useState<{ path: string; url: string }[] | null>(null);
  const [libMsg, setLibMsg] = useState("");
  const [cropFile, setCropFile] = useState<File | null>(null);

  const doUpload = async (file: File) => {
    setBusy(true);
    setErr("");
    const res = await uploadPhoto(file);
    setBusy(false);
    if ("url" in res) done.current.onUploaded(res.url);
    else setErr(res.error);
  };

  const uploadMany = async (files: File[]) => {
    const picked = files.slice(0, max);
    setBusy(true);
    setErr("");
    const urls: string[] = [];
    let failed = "";
    for (const [i, file] of picked.entries()) {
      setProgress(`${i + 1}/${picked.length} 올리는 중…`);
      const res = await uploadPhoto(file);
      if ("url" in res) urls.push(res.url);
      else failed = res.error;
    }
    setBusy(false);
    setProgress("");
    if (urls.length) done.current.onUploadedMany?.(urls);
    if (picked.length < files.length) failed ||= `남은 자리만큼 ${picked.length}장만 올렸어요.`;
    setErr(failed);
  };

  // from the file picker, or dropped onto the button
  const take = (files: File[]) => {
    if (!files.length || busy) return;
    // With a crop aspect (cover), frame it first; otherwise upload straight away.
    if (cropAspect) setCropFile(files[0]);
    else if (onUploadedMany) void uploadMany(files);
    else void doUpload(files[0]);
  };

  const toggleLib = async () => {
    const next = !libOpen;
    setLibOpen(next);
    if (!next || lib) return; // already loaded, or closing
    setLibMsg("불러오는 중…");
    const res = await listMyMediaAction();
    if (res.ok) {
      setLib(res.items);
      setLibMsg(res.items.length ? "" : "라이브러리에 사진이 없어요.");
    } else {
      setLib([]);
      setLibMsg(res.error);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 6 }}>
        <label
          className="insp-add"
          style={{ flex: 1, textAlign: "center", cursor: busy ? "default" : "pointer" }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            take([...e.dataTransfer.files].filter((f) => f.type.startsWith("image/")));
          }}
        >
          {busy ? progress || "업로드 중…" : (label ?? "+ 사진 업로드")}
          <input
            type="file"
            accept="image/*"
            multiple={!!onUploadedMany}
            hidden
            disabled={busy}
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              take(files);
            }}
          />
        </label>
        {showLibrary && (
          <button type="button" className="insp-add" style={{ flex: 1, cursor: "pointer" }} onClick={toggleLib} aria-expanded={libOpen}>
            라이브러리에서 선택
          </button>
        )}
      </div>
      {libOpen && (
        <div style={{ marginTop: 6 }}>
          {lib && lib.length > 0 ? (
            <div className="insp-photos">
              {lib.map((it) => (
                <button
                  key={it.path}
                  type="button"
                  className="insp-photo"
                  style={{ padding: 0, border: "none", background: "none", cursor: "pointer" }}
                  onClick={() => { onUploaded(it.url); setLibOpen(false); }}
                  aria-label="이 사진 사용"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.url} alt="" />
                </button>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 11, color: "var(--ink-soft, #888)", padding: "4px 0" }}>{libMsg}</div>
          )}
        </div>
      )}
      {err && <div style={{ fontSize: 11, color: "var(--wax-deep)", marginTop: 4 }}>{err}</div>}
      {cropFile && cropAspect && (
        <ImageCropper
          file={cropFile}
          aspect={cropAspect}
          onCancel={() => setCropFile(null)}
          onCropped={(f) => { setCropFile(null); void doUpload(f); }}
        />
      )}
    </div>
  );
}
