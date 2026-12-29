import { test, expect } from "@playwright/test";
import { GUEST_PHOTO_MAX_BYTES, photoRefusal } from "@/lib/invitation/guest-photos";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff]);
const data = { sections: [{ type: "guestPhotos" }], eventStart: "2027-05-15T12:00" };
const live = { visibility: "unlisted", owner_id: "u1", data };
const NOW = Date.parse("2027-05-15T15:00:00+09:00");
const status = (inv: Parameters<typeof photoRefusal>[0], size = 1000, head = JPEG, now = NOW) => photoRefusal(inv, size, head, now)?.[0] ?? 200;

test("guest photos: only a small JPEG, for a live invitation that asks for them", () => {
  expect(status(live)).toBe(200);
  expect(status(live, GUEST_PHOTO_MAX_BYTES + 1)).toBe(413);
  expect(status(live, 1000, new Uint8Array([0x89, 0x50, 0x4e]))).toBe(415); // a PNG
  expect(status(null)).toBe(403);
  expect(status({ ...live, visibility: "draft" })).toBe(403);
  expect(status({ ...live, owner_id: null })).toBe(403);
  expect(status({ ...live, data: { ...data, sections: [{ type: "cover" }] } })).toBe(403);
  expect(status(live, 1000, JPEG, Date.parse("2027-05-16T00:00:00+09:00"))).toBe(403); // closed
});
