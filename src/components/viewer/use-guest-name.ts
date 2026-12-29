"use client";

import { useSyncExternalStore } from "react";
import { guestName } from "@/lib/invitation/guest";

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/** The name in a per-guest link; "" on the server and for the ordinary link. */
export function useGuestName(): string {
  return useSyncExternalStore(subscribe, () => guestName(window.location.hash), () => "");
}
