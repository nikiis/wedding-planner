export interface NavItem {
  href: string;
  label: string;
  description?: string;
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", description: "Overview of your plan" },
  { href: "/couple", label: "Couple", description: "Bride & groom details" },
  { href: "/date", label: "Date", description: "Wedding date" },
  { href: "/budget", label: "Budget", description: "Total & breakdown" },
  { href: "/guests", label: "Guests", description: "Guest list & RSVP" },
  { href: "/bridesmaids", label: "Bridesmaids", description: "Bridesmaid party" },
  { href: "/seating", label: "Seating", description: "Table layout & seats" },
  { href: "/venue", label: "Venue", description: "Venue details" },
  { href: "/menu", label: "Menu", description: "Catering menu for the day" },
  { href: "/itinerary", label: "Itinerary", description: "Day-of schedule & timings" },
  { href: "/decorations", label: "Decorations", description: "Nested lists, notes & photos" },
  { href: "/share", label: "Share", description: "Sync with partner & backup" },
];

export const SETUP_NAV_ITEM: NavItem = {
  href: "/onboarding/welcome",
  label: "Setup wizard",
  description: "Guided onboarding",
};

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href.startsWith("/onboarding")) return pathname.startsWith("/onboarding");
  return pathname === href;
}
