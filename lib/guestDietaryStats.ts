import type { Guest } from "./types";

export interface DietaryRequirementStat {
  label: string;
  count: number;
}

export interface GuestDietaryStats {
  total: number;
  withRequirements: number;
  withoutRequirements: number;
  requirements: DietaryRequirementStat[];
}

const NO_DETAILS_LABEL = "No details provided";

function requirementLabels(guest: Guest): string[] {
  if (!guest.has_dietary_requirements) return [];

  const text = guest.dietary_requirements?.trim();
  if (!text) return [NO_DETAILS_LABEL];

  const parts = text
    .split(/[,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.length > 0 ? parts : [NO_DETAILS_LABEL];
}

function normalizeRequirementKey(label: string): string {
  return label.toLowerCase();
}

export function getGuestDietaryStats(guests: Guest[]): GuestDietaryStats {
  const relevantGuests = guests.filter((guest) => guest.rsvp_status !== "declined");
  let withRequirements = 0;
  const requirementCounts = new Map<string, DietaryRequirementStat>();

  for (const guest of relevantGuests) {
    if (!guest.has_dietary_requirements) continue;

    withRequirements += 1;
    const seen = new Set<string>();

    for (const label of requirementLabels(guest)) {
      const key = normalizeRequirementKey(label);
      if (seen.has(key)) continue;
      seen.add(key);

      const existing = requirementCounts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        requirementCounts.set(key, { label, count: 1 });
      }
    }
  }

  const requirements = [...requirementCounts.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, undefined, { sensitivity: "base" }),
  );

  return {
    total: relevantGuests.length,
    withRequirements,
    withoutRequirements: relevantGuests.length - withRequirements,
    requirements,
  };
}
