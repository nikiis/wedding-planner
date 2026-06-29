import type { VenuePreference } from "./types";

type RawVenue = VenuePreference & {
  city?: string;
  region?: string;
  country?: string;
  radius_miles?: number;
  notes?: string;
};

export function normalizeVenue(raw: RawVenue): VenuePreference {
  const legacyAddress = [raw.city, raw.region, raw.country].filter(Boolean).join(", ");
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const address = typeof raw.address === "string" ? raw.address.trim() : "";
  const postcode = typeof raw.postcode === "string" ? raw.postcode.trim() : "";

  return {
    id: raw.id,
    plan_id: raw.plan_id,
    name: name || raw.city?.trim() || "",
    address: address || legacyAddress,
    postcode,
  };
}

export function toVenueFields(data: {
  name?: string;
  address?: string;
  postcode?: string;
}): Pick<VenuePreference, "name" | "address" | "postcode"> {
  return {
    name: (data.name ?? "").trim(),
    address: (data.address ?? "").trim(),
    postcode: (data.postcode ?? "").trim(),
  };
}
