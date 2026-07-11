export const queryKeys = {
  plan: ["plan"] as const,
  date: (planId: string) => ["date", planId] as const,
  budgetAll: (planId: string) => ["budget", planId] as const,
  budget: (planId: string) => ["budget", planId, "summary"] as const,
  budgetLineItems: (planId: string) => ["budget", planId, "lineItems"] as const,
  guests: (planId: string) => ["guests", planId] as const,
  bridesmaids: (planId: string) => ["bridesmaids", planId] as const,
  seatingAll: (planId: string) => ["seating", planId] as const,
  seating: (planId: string, layoutType: string, roomId?: string | null) =>
    ["seating", planId, layoutType, roomId ?? "all"] as const,
  seatingRooms: (planId: string) => ["seatingRooms", planId] as const,
  venue: (planId: string) => ["venue", planId] as const,
  menu: (planId: string) => ["menu", planId] as const,
  tasks: (planId: string) => ["tasks", planId] as const,
  itinerary: (planId: string) => ["itinerary", planId] as const,
  decorations: (planId: string) => ["decorations", planId] as const,
};
