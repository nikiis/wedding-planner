"use client";

import { useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import { formatGuestAttendance, formatGuestSide, formatRsvpStatus, getPartnerLabels, guestNeedsAddressWarning } from "@/lib/helpers";
import { exportGuestsCsv } from "@/lib/guestCsv";
import { useDeleteGuest, useGuests, useImportGuests } from "@/features/guests/queries";
import { usePlan } from "@/features/plan/queries";
import type { Guest, GuestAttendance, GuestSide, RsvpStatus } from "@/lib/types";
import GuestForm from "./GuestForm";
import GuestDetailModal from "./GuestDetailModal";

type RsvpFilter = "all" | RsvpStatus;
type AttendanceFilter = "all" | GuestAttendance;
type DietaryFilter = "all" | "yes" | "no";
type GuestSortColumn = "name" | "group" | "side" | "rsvp" | "attendance";
type SortDirection = "asc" | "desc";

interface GuestSort {
  column: GuestSortColumn;
  direction: SortDirection;
}

const DEFAULT_SORT: GuestSort = { column: "name", direction: "asc" };

const RSVP_ORDER: Record<RsvpStatus, number> = {
  pending: 0,
  accepted: 1,
  declined: 2,
};

const ATTENDANCE_ORDER: Record<GuestAttendance, number> = {
  full_day: 0,
  evening_only: 1,
};

const SIDE_ORDER: Record<GuestSide, number> = {
  partner_a: 0,
  partner_b: 1,
  both: 2,
  unspecified: 3,
};

interface GuestFilters {
  search: string;
  rsvp: RsvpFilter;
  attendance: AttendanceFilter;
  dietary: DietaryFilter;
  group: string;
}

const UNGROUPED_GROUP_FILTER = "__ungrouped__";

const DEFAULT_FILTERS: GuestFilters = {
  search: "",
  rsvp: "all",
  attendance: "all",
  dietary: "all",
  group: "all",
};

function hasActiveFilters(filters: GuestFilters): boolean {
  return (
    filters.search.trim().length > 0 ||
    filters.rsvp !== "all" ||
    filters.attendance !== "all" ||
    filters.dietary !== "all" ||
    filters.group !== "all"
  );
}

function filterGuests(guests: Guest[], filters: GuestFilters): Guest[] {
  const q = filters.search.trim().toLowerCase();

  return guests.filter((guest) => {
    if (q) {
      const matchesSearch =
        guest.name.toLowerCase().includes(q) ||
        guest.email?.toLowerCase().includes(q) ||
        guest.group_label?.toLowerCase().includes(q) ||
        guest.address_city?.toLowerCase().includes(q) ||
        guest.telephone?.includes(q) ||
        guest.dietary_requirements?.toLowerCase().includes(q);

      if (!matchesSearch) return false;
    }

    if (filters.rsvp !== "all" && (guest.rsvp_status ?? "pending") !== filters.rsvp) {
      return false;
    }

    if (filters.attendance !== "all" && (guest.attendance ?? "full_day") !== filters.attendance) {
      return false;
    }

    if (filters.dietary === "yes" && !guest.has_dietary_requirements) {
      return false;
    }

    if (filters.dietary === "no" && guest.has_dietary_requirements) {
      return false;
    }

    if (filters.group !== "all") {
      const guestGroup = guest.group_label?.trim() ?? "";
      if (filters.group === UNGROUPED_GROUP_FILTER) {
        if (guestGroup) return false;
      } else if (guestGroup !== filters.group) {
        return false;
      }
    }

    return true;
  });
}

function sortGuests(guests: Guest[], sort: GuestSort): Guest[] {
  const sorted = [...guests];
  const directionMultiplier = sort.direction === "asc" ? 1 : -1;

  sorted.sort((a, b) => {
    let comparison = 0;

    switch (sort.column) {
      case "name":
        comparison = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
        break;
      case "group":
        comparison = (a.group_label ?? "").localeCompare(b.group_label ?? "", undefined, {
          sensitivity: "base",
        });
        break;
      case "side":
        comparison = SIDE_ORDER[a.side ?? "unspecified"] - SIDE_ORDER[b.side ?? "unspecified"];
        break;
      case "rsvp":
        comparison = RSVP_ORDER[a.rsvp_status ?? "pending"] - RSVP_ORDER[b.rsvp_status ?? "pending"];
        break;
      case "attendance":
        comparison =
          ATTENDANCE_ORDER[a.attendance ?? "full_day"] - ATTENDANCE_ORDER[b.attendance ?? "full_day"];
        break;
    }

    return comparison * directionMultiplier;
  });

  return sorted;
}

interface SortableColumnHeaderProps {
  label: string;
  column: GuestSortColumn;
  sort: GuestSort;
  onSort: (column: GuestSortColumn) => void;
}

function SortableColumnHeader({ label, column, sort, onSort }: SortableColumnHeaderProps) {
  const isActive = sort.column === column;
  const indicator = !isActive ? "↕" : sort.direction === "asc" ? "↑" : "↓";

  return (
    <th className="px-4 py-3 font-medium">
      <button
        type="button"
        className={`inline-flex cursor-pointer items-center gap-1 hover:text-stone-900 ${
          isActive ? "text-stone-900" : "text-stone-600"
        }`}
        onClick={() => onSort(column)}
        aria-sort={isActive ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
      >
        <span>{label}</span>
        <span className="text-xs text-stone-400" aria-hidden="true">
          {indicator}
        </span>
      </button>
    </th>
  );
}

interface GuestListProps {
  planId: string;
}

export default function GuestList({ planId }: GuestListProps) {
  const { data: plan } = usePlan();
  const { data: guests = [], isLoading } = useGuests(planId);
  const partnerLabels = getPartnerLabels(plan ?? undefined);
  const deleteGuest = useDeleteGuest();
  const importGuests = useImportGuests();

  const [filters, setFilters] = useState<GuestFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<GuestSort>(DEFAULT_SORT);
  const [showMissingAddressOnly, setShowMissingAddressOnly] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [viewingGuest, setViewingGuest] = useState<Guest | null>(null);
  const [bulkText, setBulkText] = useState("");
  const [showBulk, setShowBulk] = useState(false);

  const filtered = useMemo(() => {
    const matches = filterGuests(guests, filters);
    if (!showMissingAddressOnly) return matches;
    return matches.filter((guest) => guestNeedsAddressWarning(guest));
  }, [guests, filters, showMissingAddressOnly]);
  const displayedGuests = useMemo(() => sortGuests(filtered, sort), [filtered, sort]);
  const filtersActive = hasActiveFilters(filters) || showMissingAddressOnly;

  const attendanceCounts = useMemo(() => {
    const counts = { full_day: 0, evening_only: 0 };
    for (const g of guests) {
      const attendance = g.attendance ?? "full_day";
      counts[attendance]++;
    }
    return counts;
  }, [guests]);

  const rsvpCounts = useMemo(() => {
    const counts = { pending: 0, accepted: 0, declined: 0 };
    for (const g of guests) {
      const status = g.rsvp_status ?? "pending";
      counts[status]++;
    }
    return counts;
  }, [guests]);

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const g of guests) {
      const key = g.group_label || "Ungrouped";
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [guests]);

  const groupOptions = useMemo(() => {
    const labels = new Set<string>();
    let hasUngrouped = false;

    for (const guest of guests) {
      const label = guest.group_label?.trim();
      if (label) {
        labels.add(label);
      } else {
        hasUngrouped = true;
      }
    }

    return {
      labels: [...labels].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
      hasUngrouped,
    };
  }, [guests]);

  const missingAddressCount = useMemo(
    () => guests.filter((guest) => guestNeedsAddressWarning(guest)).length,
    [guests],
  );

  const handleEditGuest = (guest: Guest) => {
    setEditingGuest(guest);
    setShowForm(false);
    setViewingGuest(null);
  };

  const handleDelete = async (guest: Guest) => {
    if (!confirm(`Remove ${guest.name} from the guest list?`)) return;
    await deleteGuest.mutateAsync({ id: guest.id, planId });
  };

  const handleBulkImport = async () => {
    if (!bulkText.trim()) return;
    const count = await importGuests.mutateAsync({ planId, text: bulkText });
    setBulkText("");
    setShowBulk(false);
    alert(`Added ${count} guest${count === 1 ? "" : "s"}.`);
  };

  const handleExport = () => {
    if (displayedGuests.length === 0) return;
    const suffix = filtersActive ? "-filtered" : "";
    exportGuestsCsv(displayedGuests, `guest-list${suffix}.csv`);
  };

  const handleSort = (column: GuestSortColumn) => {
    setSort((current) => {
      if (current.column === column) {
        return { column, direction: current.direction === "asc" ? "desc" : "asc" };
      }
      return { column, direction: "asc" };
    });
  };

  const updateFilter = <K extends keyof GuestFilters>(key: K, value: GuestFilters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setShowMissingAddressOnly(false);
  };

  if (isLoading) {
    return <p className="text-stone-500">Loading guests…</p>;
  }

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="space-y-3">
          <div>
            <Label htmlFor="guest-search">Search</Label>
            <Input
              id="guest-search"
              placeholder="Name, email, group, city, phone…"
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-1 flex-wrap items-end gap-3">
              <div className="min-w-[10rem] flex-1 basis-[10rem]">
                <Label htmlFor="rsvp-filter">RSVP</Label>
                <Select
                  id="rsvp-filter"
                  value={filters.rsvp}
                  onChange={(e) => updateFilter("rsvp", e.target.value as RsvpFilter)}
                >
                  <option value="all">All</option>
                  <option value="pending">Pending</option>
                  <option value="accepted">Accepted</option>
                  <option value="declined">Declined</option>
                </Select>
              </div>
              <div className="min-w-[10rem] flex-1 basis-[10rem]">
                <Label htmlFor="attendance-filter">Attendance</Label>
                <Select
                  id="attendance-filter"
                  value={filters.attendance}
                  onChange={(e) => updateFilter("attendance", e.target.value as AttendanceFilter)}
                >
                  <option value="all">All</option>
                  <option value="full_day">Full day</option>
                  <option value="evening_only">Evening only</option>
                </Select>
              </div>
              <div className="min-w-[10rem] flex-1 basis-[10rem]">
                <Label htmlFor="group-filter">Group</Label>
                <Select
                  id="group-filter"
                  value={filters.group}
                  onChange={(e) => updateFilter("group", e.target.value)}
                >
                  <option value="all">All groups</option>
                  {groupOptions.labels.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                  {groupOptions.hasUngrouped && <option value={UNGROUPED_GROUP_FILTER}>Ungrouped</option>}
                </Select>
              </div>
              <div className="min-w-[10rem] flex-1 basis-[10rem]">
                <Label htmlFor="dietary-filter">Dietary requirements</Label>
                <Select
                  id="dietary-filter"
                  value={filters.dietary}
                  onChange={(e) => updateFilter("dietary", e.target.value as DietaryFilter)}
                >
                  <option value="all">All</option>
                  <option value="yes">Has requirements</option>
                  <option value="no">None</option>
                </Select>
              </div>
            </div>
            {filtersActive && (
              <Button variant="ghost" onClick={clearFilters} className="shrink-0">
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {filtersActive && (
          <p className="text-sm text-stone-500">
            Showing {displayedGuests.length} of {guests.length} guest{guests.length === 1 ? "" : "s"}
            {showMissingAddressOnly && " · missing address only"}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={handleExport}
            disabled={displayedGuests.length === 0}
          >
            Export CSV
          </Button>
          <Button variant="secondary" onClick={() => setShowBulk(!showBulk)}>
            Bulk add
          </Button>
          <Button
            onClick={() => {
              setEditingGuest(null);
              setShowForm(true);
            }}
          >
            Add guest
          </Button>
        </div>
      </Card>

      {missingAddressCount > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <button
            type="button"
            className="cursor-pointer font-semibold text-amber-950 underline decoration-amber-700/50 underline-offset-2 hover:decoration-amber-900"
            onClick={() => setShowMissingAddressOnly((current) => !current)}
          >
            {missingAddressCount}
          </button>{" "}
          full-day guest{missingAddressCount === 1 ? "" : "s"}{" "}
          {missingAddressCount === 1 ? "is" : "are"} missing an address. Evening-only guests are not
          flagged.
          {showMissingAddressOnly && (
            <span className="ml-2">
              ·{" "}
              <button
                type="button"
                className="cursor-pointer font-medium text-amber-950 underline decoration-amber-700/50 underline-offset-2 hover:decoration-amber-900"
                onClick={() => setShowMissingAddressOnly(false)}
              >
                Show all guests
              </button>
            </span>
          )}
        </div>
      )}

      {showBulk && (
        <Card>
          <Label>Paste guests (one per line: Name, email, phone, group)</Label>
          <Textarea
            rows={5}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={"Jane Smith, jane@example.com\nJohn Smith, john@example.com, 555-0100, Smith family"}
            className="mt-2"
          />
          <div className="mt-3 flex gap-2">
            <Button onClick={handleBulkImport} disabled={importGuests.isPending}>
              Import
            </Button>
            <Button variant="secondary" onClick={() => setShowBulk(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {(showForm || editingGuest) && (
        <Card>
          <h3 className="mb-4 font-medium">{editingGuest ? "Edit guest" : "New guest"}</h3>
          <GuestForm
            planId={planId}
            guest={editingGuest ?? undefined}
            onSaved={() => {
              setShowForm(false);
              setEditingGuest(null);
            }}
            onCancel={() => {
              setShowForm(false);
              setEditingGuest(null);
            }}
          />
        </Card>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title={guests.length === 0 ? "No guests yet" : "No matches"}
          description={
            guests.length === 0
              ? "Add guests one at a time or paste a list."
              : showMissingAddressOnly
                ? "No full-day guests missing an address match your current filters."
                : "Try adjusting your search or filters."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
              <tr>
                <SortableColumnHeader label="Name" column="name" sort={sort} onSort={handleSort} />
                <SortableColumnHeader label="Group" column="group" sort={sort} onSort={handleSort} />
                <SortableColumnHeader label="Side" column="side" sort={sort} onSort={handleSort} />
                <SortableColumnHeader label="RSVP" column="rsvp" sort={sort} onSort={handleSort} />
                <SortableColumnHeader label="Attendance" column="attendance" sort={sort} onSort={handleSort} />
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayedGuests.map((guest) => (
                <tr key={guest.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-stone-900">
                    <button
                      type="button"
                      className="cursor-pointer text-left hover:text-rose-700 hover:underline"
                      onClick={() => setViewingGuest(guest)}
                    >
                      {guest.name}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-stone-600">{guest.group_label || "—"}</td>
                  <td className="px-4 py-3 text-stone-600">{formatGuestSide(guest.side, partnerLabels)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        (guest.rsvp_status ?? "pending") === "accepted"
                          ? "bg-green-100 text-green-800"
                          : (guest.rsvp_status ?? "pending") === "declined"
                            ? "bg-stone-200 text-stone-600"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {formatRsvpStatus(guest.rsvp_status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-stone-600">
                    {formatGuestAttendance(guest.attendance)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="cursor-pointer text-stone-600 hover:underline"
                        onClick={() => setViewingGuest(guest)}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="cursor-pointer text-rose-600 hover:underline"
                        onClick={() => handleEditGuest(guest)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="cursor-pointer text-stone-500 hover:text-red-600"
                        onClick={() => handleDelete(guest)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <GuestDetailModal
        guest={viewingGuest}
        onClose={() => setViewingGuest(null)}
        onEdit={handleEditGuest}
      />

      <div className="rounded-lg bg-stone-100 px-4 py-3 text-sm text-stone-600">
        <strong>{guests.length}</strong> guest{guests.length === 1 ? "" : "s"} total
        <span className="ml-2">
          · RSVP: {rsvpCounts.accepted} accepted, {rsvpCounts.pending} pending, {rsvpCounts.declined} declined
        </span>
        <span className="ml-2">
          · {attendanceCounts.full_day} full day, {attendanceCounts.evening_only} evening only
        </span>
        {Object.keys(groupCounts).length > 0 && (
          <span className="ml-2">
            ·{" "}
            {Object.entries(groupCounts)
              .map(([group, count]) => `${group}: ${count}`)
              .join(", ")}
          </span>
        )}
        {missingAddressCount > 0 && (
          <span className="ml-2">· {missingAddressCount} full-day missing address</span>
        )}
      </div>
    </div>
  );
}
