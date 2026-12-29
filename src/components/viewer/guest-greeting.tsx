"use client";

import { useGuestName } from "./use-guest-name";

export function GuestGreeting() {
  const name = useGuestName();
  return name ? <p className="iv-greet">{name}님, 초대합니다</p> : null;
}
