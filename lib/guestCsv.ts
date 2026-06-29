import type { Guest } from "./types";

const CSV_HEADERS = [
  "name",
  "email",
  "telephone",
  "group_label",
  "side",
  "address_house_number",
  "address_street",
  "address_line2",
  "address_city",
  "address_region",
  "address_postcode",
  "address_country",
  "rsvp_status",
  "attendance",
  "has_dietary_requirements",
  "dietary_requirements",
] as const;

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function guestToRow(guest: Guest): string[] {
  return [
    guest.name,
    guest.email ?? "",
    guest.telephone ?? "",
    guest.group_label ?? "",
    guest.side,
    guest.address_house_number ?? "",
    guest.address_street ?? "",
    guest.address_line2 ?? "",
    guest.address_city ?? "",
    guest.address_region ?? "",
    guest.address_postcode ?? "",
    guest.address_country ?? "",
    guest.rsvp_status ?? "pending",
    guest.attendance ?? "full_day",
    guest.has_dietary_requirements ? "true" : "false",
    guest.dietary_requirements ?? "",
  ];
}

export function guestsToCsv(guests: Guest[]): string {
  const headerLine = CSV_HEADERS.join(",");
  const dataLines = guests.map((guest) => guestToRow(guest).map(escapeCsvField).join(","));
  return [headerLine, ...dataLines].join("\n");
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportGuestsCsv(guests: Guest[], filename = "guest-list.csv"): void {
  downloadCsv(filename, guestsToCsv(guests));
}
