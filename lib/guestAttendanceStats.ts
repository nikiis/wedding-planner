import type { Guest } from "./types";

export interface GuestAttendanceStats {
  total: number;
  fullDay: number;
  eveningOnly: number;
}

export function getGuestAttendanceStats(guests: Guest[]): GuestAttendanceStats {
  let fullDay = 0;
  let eveningOnly = 0;

  for (const guest of guests) {
    if (guest.attendance === "evening_only") {
      eveningOnly += 1;
    } else {
      fullDay += 1;
    }
  }

  return { total: guests.length, fullDay, eveningOnly };
}
