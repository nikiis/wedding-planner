import type { Guest } from "./types";

export interface GuestRsvpStats {
  total: number;
  rsvped: number;
  notRsvped: number;
}

export function getGuestRsvpStats(guests: Guest[]): GuestRsvpStats {
  let rsvped = 0;
  let notRsvped = 0;

  for (const guest of guests) {
    if (guest.rsvp_status === "pending") {
      notRsvped += 1;
    } else {
      rsvped += 1;
    }
  }

  return { total: guests.length, rsvped, notRsvped };
}
