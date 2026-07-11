import type { SeatingLayoutType } from "./types";

export const SEATING_LAYOUTS: Array<{
  type: SeatingLayoutType;
  label: string;
  description: string;
  addTableLabel: string;
  tableLabelPrefix: string;
}> = [
  {
    type: "reception",
    label: "Reception / meal",
    description: "Plan where guests sit for the meal. Use rooms for separate spaces (e.g. barn and marquee).",
    addTableLabel: "Add rectangular table",
    tableLabelPrefix: "Table",
  },
  {
    type: "ceremony",
    label: "Ceremony",
    description: "Place individual seats and drag them into rows.",
    addTableLabel: "Add seat",
    tableLabelPrefix: "Seat",
  },
];

export function getSeatingLayoutMeta(layoutType: SeatingLayoutType) {
  return SEATING_LAYOUTS.find((layout) => layout.type === layoutType) ?? SEATING_LAYOUTS[0];
}
