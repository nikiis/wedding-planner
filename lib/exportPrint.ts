import { groupMenuItemsByCourse } from "./cateringConstants";
import type { PlanSnapshotV1 } from "./planSnapshot";
import type { Guest, MenuItem } from "./types";

export function openPrintableGuests(guests: Guest[], title: string): void {
  const rows = guests
    .map(
      (guest) =>
        `<tr><td>${escapeHtml(guest.name)}</td><td>${escapeHtml(guest.rsvp_status)}</td><td>${escapeHtml(guest.attendance)}</td><td>${escapeHtml(guest.dietary_requirements ?? "")}</td></tr>`,
    )
    .join("");

  openPrintWindow(
    title,
    `<h1>${escapeHtml(title)}</h1>
    <table>
      <thead><tr><th>Name</th><th>RSVP</th><th>Attendance</th><th>Dietary</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`,
  );
}

export function openPrintableMenu(items: MenuItem[], notes: string | undefined, title: string): void {
  const grouped = groupMenuItemsByCourse(items);
  const sections = grouped
    .map(
      (group) =>
        `<h2>${escapeHtml(group.label)}</h2><ul>${group.items.map((item) => `<li><strong>${escapeHtml(item.name)}</strong>${item.description ? ` — ${escapeHtml(item.description)}` : ""}</li>`).join("")}</ul>`,
    )
    .join("");

  openPrintWindow(
    title,
    `<h1>${escapeHtml(title)}</h1>
    ${notes ? `<p><em>${escapeHtml(notes)}</em></p>` : ""}
    ${sections || "<p>No dishes yet.</p>"}`,
  );
}

export function openPrintablePlanSummary(snapshot: PlanSnapshotV1, title: string): void {
  openPrintWindow(
    title,
    `<h1>${escapeHtml(title)}</h1>
    <p><strong>Couple:</strong> ${escapeHtml(snapshot.plan.bride_name ?? "")} & ${escapeHtml(snapshot.plan.groom_name ?? "")}</p>
    <p><strong>Guests:</strong> ${snapshot.guests.length}</p>
    <p><strong>Venue:</strong> ${escapeHtml(snapshot.venue?.name ?? "Not set")}</p>
    <p><strong>Menu items:</strong> ${snapshot.menuItems.length}</p>
    <p class="muted">Exported ${escapeHtml(new Date(snapshot.exportedAt).toLocaleString())}</p>`,
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function openPrintWindow(title: string, bodyHtml: string): void {
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  body { font-family: Georgia, serif; max-width: 720px; margin: 2rem auto; color: #1c1917; }
  h1 { font-size: 1.5rem; margin-bottom: 1rem; }
  h2 { font-size: 1rem; text-transform: uppercase; letter-spacing: 0.05em; color: #78716c; margin-top: 1.5rem; }
  table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
  th, td { border-bottom: 1px solid #e7e5e4; padding: 0.5rem; text-align: left; }
  ul { padding-left: 1.25rem; }
  .muted { color: #78716c; font-size: 0.85rem; margin-top: 2rem; }
</style></head><body>${bodyHtml}</body></html>`;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
}
