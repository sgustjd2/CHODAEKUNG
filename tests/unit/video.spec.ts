import { test, expect } from "@playwright/test";
import { youtubeId } from "../../src/lib/invitation/video";
import { invitationMeta } from "../../src/lib/invitation/meta";
import { sampleInvitations } from "../../src/lib/invitation/samples";

test("only a YouTube video link gives an id to embed", () => {
  const id = "dQw4w9WgXcQ";
  for (const url of [`https://youtu.be/${id}?si=abc`, `https://www.youtube.com/watch?v=${id}&t=3`, `m.youtube.com/live/${id}`, ` youtube.com/embed/${id} `]) {
    expect(youtubeId(url), url).toEqual({ id, vertical: false });
  }
  expect(youtubeId(`https://youtube.com/shorts/${id}`)).toEqual({ id, vertical: true });
  for (const url of ["", "영상", `https://evil.example/watch?v=${id}`, `https://youtube.com.evil.example/embed/${id}`, "https://youtu.be/short", `javascript:alert("${id}")`, "https://www.youtube.com/@channel"]) {
    expect(youtubeId(url), url).toBeNull();
  }
});

test("the link card says the creator's words, and falls back to the content when blank", () => {
  const inv = sampleInvitations["jisoo-minjun"];
  const auto = invitationMeta(inv);
  expect(invitationMeta({ ...inv, share: { title: " 우리 결혼해요 ", description: "  " } })).toEqual({ ...auto, title: "우리 결혼해요" });
  expect(invitationMeta({ ...inv, share: { image: "https://x.test/card.jpg" } })).toEqual({ ...auto, image: "https://x.test/card.jpg" });
});
