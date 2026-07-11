"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Select from "@/components/ui/Select";
import GuestSearchSelect from "@/features/guests/GuestSearchSelect";
import { useGuests } from "@/features/guests/queries";
import {
  useAddSeatingTable,
  useAssignSeat,
  useDeleteSeatingTable,
  useSeatingLayout,
  useUpdateSeatingTable,
} from "@/features/seating/queries";
import { getSeatingLayoutMeta } from "@/lib/seatingConstants";
import { getSeatingAssignableGuests, isFullDayGuest } from "@/lib/helpers";
import { getSeatCount } from "@/lib/seatingLayout";
import type { Guest, SeatingLayoutType, SeatingTable } from "@/lib/types";

const SeatingCanvas = dynamic(() => import("@/features/seating/SeatingCanvas"), { ssr: false });
const CeremonySeatingCanvas = dynamic(() => import("@/features/seating/CeremonySeatingCanvas"), {
  ssr: false,
});

interface SeatingPlannerProps {
  planId: string;
  layoutType: SeatingLayoutType;
  /** Required for reception layouts — scopes tables to one room. */
  roomId?: string | null;
}

export default function SeatingPlanner({ planId, layoutType, roomId = null }: SeatingPlannerProps) {
  const isCeremony = layoutType === "ceremony";
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 560 });
  const [selectedSeat, setSelectedSeat] = useState<{ tableId: string; seatIndex: number } | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);

  const layoutMeta = getSeatingLayoutMeta(layoutType);

  const { data: layout, isLoading } = useSeatingLayout(planId, layoutType, roomId);
  const { data: guests = [] } = useGuests(planId);
  const addTable = useAddSeatingTable();
  const updateTable = useUpdateSeatingTable();
  const deleteTable = useDeleteSeatingTable();
  const assignSeat = useAssignSeat();

  const tables = layout?.tables ?? [];
  const assignments = layout?.assignments ?? [];

  const seatingGuests = useMemo(() => guests.filter(isFullDayGuest), [guests]);

  const guestsById = useMemo(() => new Map(guests.map((guest) => [guest.id, guest])), [guests]);

  const assignedGuestIds = useMemo(
    () => new Set(layout?.layoutAssignedGuestIds ?? assignments.map((a) => a.guest_id)),
    [layout?.layoutAssignedGuestIds, assignments],
  );

  const unassignedGuests = useMemo(
    () => seatingGuests.filter((guest) => !assignedGuestIds.has(guest.id)),
    [assignedGuestIds, seatingGuests],
  );

  const selectedTable = tables.find((table) => table.id === selectedTableId) ?? null;
  const selectedCeremonySeat = tables.find((table) => table.id === selectedSeatId) ?? null;
  const selectedAssignment = isCeremony
    ? assignments.find((assignment) => assignment.table_id === selectedSeatId && assignment.seat_index === 0)
    : selectedSeat
      ? assignments.find(
          (assignment) =>
            assignment.table_id === selectedSeat.tableId && assignment.seat_index === selectedSeat.seatIndex,
        )
      : null;

  useEffect(() => {
    const element = canvasContainerRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(entry.contentRect.width, 320);
      setCanvasSize({ width, height: Math.max(480, Math.min(640, width * 0.65)) });
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const handleAssignGuest = async (guestId: string | null) => {
    if (isCeremony) {
      if (!selectedSeatId) return;
      await assignSeat.mutateAsync({
        planId,
        layoutType,
        tableId: selectedSeatId,
        seatIndex: 0,
        guestId,
      });
      return;
    }

    if (!selectedSeat) return;
    await assignSeat.mutateAsync({
      planId,
      layoutType,
      tableId: selectedSeat.tableId,
      seatIndex: selectedSeat.seatIndex,
      guestId,
    });
  };

  const handleQuickAssign = async (guest: Guest) => {
    if (isCeremony) {
      if (selectedSeatId) {
        await assignSeat.mutateAsync({
          planId,
          layoutType,
          tableId: selectedSeatId,
          seatIndex: 0,
          guestId: guest.id,
        });
        return;
      }

      for (const seat of tables) {
        const taken = assignments.some((assignment) => assignment.table_id === seat.id);
        if (!taken) {
          await assignSeat.mutateAsync({
            planId,
            layoutType,
            tableId: seat.id,
            seatIndex: 0,
            guestId: guest.id,
          });
          setSelectedSeatId(seat.id);
          return;
        }
      }
      return;
    }

    if (selectedSeat) {
      await assignSeat.mutateAsync({
        planId,
        layoutType,
        tableId: selectedSeat.tableId,
        seatIndex: selectedSeat.seatIndex,
        guestId: guest.id,
      });
      return;
    }

    for (const table of tables) {
      const seatCount = getSeatCount(table.seats_per_side, table.end_seats ?? 0);
      for (let seatIndex = 0; seatIndex < seatCount; seatIndex += 1) {
        const taken = assignments.some(
          (assignment) => assignment.table_id === table.id && assignment.seat_index === seatIndex,
        );
        if (!taken) {
          await assignSeat.mutateAsync({
            planId,
            layoutType,
            tableId: table.id,
            seatIndex,
            guestId: guest.id,
          });
          setSelectedSeat({ tableId: table.id, seatIndex });
          setSelectedTableId(table.id);
          return;
        }
      }
    }
  };

  const updateSelectedTable = async (data: Partial<SeatingTable>) => {
    if (!selectedTable) return;
    await updateTable.mutateAsync({ planId, id: selectedTable.id, data });
  };

  if (isLoading) {
    return <p className="text-stone-500">Loading seating plan…</p>;
  }

  if (guests.length === 0) {
    return (
      <EmptyState
        title="Add guests first"
        description="Your seating chart assigns seats to guests from your guest list."
        action={
          <Link href="/guests">
            <Button>Go to guest list</Button>
          </Link>
        }
      />
    );
  }

  if (seatingGuests.length === 0) {
    return (
      <EmptyState
        title="No full-day guests"
        description="Seating is for full-day guests only. Evening-only guests are not shown here."
        action={
          <Link href="/guests">
            <Button>Go to guest list</Button>
          </Link>
        }
      />
    );
  }

  const guestAssignmentPanel = (
    <div className="rounded-lg border border-stone-200 p-4">
      <h3 className="font-medium text-stone-900">Unassigned guests</h3>
      <p className="mt-1 text-sm text-stone-500">
        Full-day guests only. Guests seated in another room count as assigned. Select a seat, then click a guest — or pick from the seat dropdown.
      </p>
      <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto">
        {unassignedGuests.length === 0 ? (
          <li className="text-sm text-stone-400">All full-day guests are seated.</li>
        ) : (
          unassignedGuests.map((guest) => (
            <li key={guest.id}>
              <button
                type="button"
                className="w-full rounded-md px-2 py-1.5 text-left text-sm text-stone-700 hover:bg-stone-100"
                onClick={() => handleQuickAssign(guest)}
              >
                {guest.name}
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );

  if (isCeremony) {
    return (
      <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <div className="rounded-lg border border-stone-200 bg-stone-50 p-4">
            <h3 className="font-medium text-stone-900">Seats</h3>
            <p className="mt-1 text-sm text-stone-500">
              Add individual seats and drag them on the canvas to arrange rows.
            </p>
            <Button
              type="button"
              className="mt-3 w-full"
              onClick={() => addTable.mutate({ planId, layoutType, roomId })}
              disabled={addTable.isPending}
            >
              {layoutMeta.addTableLabel}
            </Button>
          </div>

          {selectedCeremonySeat && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
              <h3 className="font-medium text-rose-900">Selected seat</h3>
              <p className="mt-1 text-sm text-rose-800">{selectedCeremonySeat.label}</p>
              <div className="mt-3">
                <GuestSearchSelect
                  id="assign-guest-ceremony"
                  label="Assign guest"
                  guests={getSeatingAssignableGuests(guests, selectedAssignment?.guest_id)}
                  value={selectedAssignment?.guest_id ?? ""}
                  onChange={(guestId) => handleAssignGuest(guestId || null)}
                  emptyOptionLabel="Empty seat"
                  formatGuestLabel={(guest) =>
                    `${guest.name}${
                      assignedGuestIds.has(guest.id) && guest.id !== selectedAssignment?.guest_id
                        ? " (move)"
                        : ""
                    }`
                  }
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                className="mt-3 w-full"
                onClick={() => {
                  if (!confirm(`Delete ${selectedCeremonySeat.label}?`)) return;
                  deleteTable.mutate({ planId, id: selectedCeremonySeat.id });
                  setSelectedSeatId(null);
                }}
              >
                Delete seat
              </Button>
            </div>
          )}

          {guestAssignmentPanel}
        </aside>

        <div ref={canvasContainerRef} className="min-h-[480px] overflow-hidden rounded-xl border border-stone-200">
          {tables.length === 0 ? (
            <div className="flex h-full min-h-[480px] items-center justify-center bg-stone-50 p-6">
              <EmptyState
                title="No seats yet"
                description="Add individual seats and drag them into rows facing the altar."
                action={
                  <Button
                    onClick={() => addTable.mutate({ planId, layoutType, roomId })}
                    disabled={addTable.isPending}
                  >
                    Add first seat
                  </Button>
                }
              />
            </div>
          ) : (
            <CeremonySeatingCanvas
              width={canvasSize.width}
              height={canvasSize.height}
              seats={tables}
              assignments={assignments}
              guestsById={guestsById}
              selectedSeatId={selectedSeatId}
              onSelectSeat={setSelectedSeatId}
              onSeatDragEnd={(seatId, x, y) => {
                updateTable.mutate({ planId, id: seatId, data: { x, y } });
              }}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <div className="rounded-lg border border-stone-200 bg-stone-50 p-4">
          <h3 className="font-medium text-stone-900">Tables</h3>
          <p className="mt-1 text-sm text-stone-500">Drag tables on the canvas to arrange your floor plan.</p>
          <Button
            type="button"
            className="mt-3 w-full"
            onClick={() => addTable.mutate({ planId, layoutType, roomId })}
            disabled={addTable.isPending}
          >
            {layoutMeta.addTableLabel}
          </Button>
        </div>

        {selectedTable && (
          <div className="rounded-lg border border-stone-200 p-4">
            <h3 className="font-medium text-stone-900">Selected table</h3>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="table-label">Label</Label>
                <Input
                  id="table-label"
                  key={`${selectedTable.id}-${selectedTable.label}`}
                  defaultValue={selectedTable.label}
                  onBlur={(event) => {
                    const value = event.target.value.trim();
                    if (value && value !== selectedTable.label) {
                      updateSelectedTable({ label: value });
                    }
                  }}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="seats-per-side">Seats per long side</Label>
                <Select
                  id="seats-per-side"
                  value={String(selectedTable.seats_per_side)}
                  onChange={(event) =>
                    updateSelectedTable({ seats_per_side: parseInt(event.target.value, 10) })
                  }
                  className="mt-1"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
                    <option key={count} value={count}>
                      {count} per long side ({count * 2} seats)
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="end-seats">Seats on each end</Label>
                <Select
                  id="end-seats"
                  value={String(selectedTable.end_seats ?? 0)}
                  onChange={(event) =>
                    updateSelectedTable({ end_seats: parseInt(event.target.value, 10) })
                  }
                  className="mt-1"
                >
                  <option value={0}>None</option>
                  <option value={1}>1 per end (+2 total)</option>
                  <option value={2}>2 per end (+4 total)</option>
                </Select>
                <p className="mt-1 text-xs text-stone-500">
                  {getSeatCount(selectedTable.seats_per_side, selectedTable.end_seats ?? 0)} seats total
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() =>
                  updateSelectedTable({
                    rotation: ((selectedTable.rotation ?? 0) + 90) % 360,
                  })
                }
              >
                Rotate 90°
              </Button>
              {selectedTable.rotation ? (
                <p className="text-xs text-stone-500">Rotation: {selectedTable.rotation}°</p>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  if (!confirm(`Delete ${selectedTable.label}?`)) return;
                  deleteTable.mutate({ planId, id: selectedTable.id });
                  setSelectedTableId(null);
                  setSelectedSeat(null);
                }}
              >
                Delete table
              </Button>
            </div>
          </div>
        )}

        {selectedSeat && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
            <h3 className="font-medium text-rose-900">Selected seat</h3>
            <p className="mt-1 text-sm text-rose-800">
              {selectedTable?.label ?? "Table"} · Seat {selectedSeat.seatIndex + 1}
            </p>
            <div className="mt-3">
              <GuestSearchSelect
                id="assign-guest"
                label="Assign guest"
                guests={getSeatingAssignableGuests(guests, selectedAssignment?.guest_id)}
                value={selectedAssignment?.guest_id ?? ""}
                onChange={(guestId) => handleAssignGuest(guestId || null)}
                emptyOptionLabel="Empty seat"
                formatGuestLabel={(guest) =>
                  `${guest.name}${
                    assignedGuestIds.has(guest.id) && guest.id !== selectedAssignment?.guest_id
                      ? " (move)"
                      : ""
                  }`
                }
              />
            </div>
          </div>
        )}

        {guestAssignmentPanel}
      </aside>

      <div ref={canvasContainerRef} className="min-h-[480px] overflow-hidden rounded-xl border border-stone-200">
        {tables.length === 0 ? (
          <div className="flex h-full min-h-[480px] items-center justify-center bg-stone-50 p-6">
            <EmptyState
              title="No tables yet"
              description="Add a rectangular table to start building your floor plan."
              action={
                <Button
                  onClick={() => addTable.mutate({ planId, layoutType, roomId })}
                  disabled={addTable.isPending}
                >
                  Add first table
                </Button>
              }
            />
          </div>
        ) : (
          <SeatingCanvas
            width={canvasSize.width}
            height={canvasSize.height}
            tables={tables}
            assignments={assignments}
            guestsById={guestsById}
            selectedSeat={selectedSeat}
            selectedTableId={selectedTableId}
            onSelectSeat={(tableId, seatIndex) => {
              setSelectedSeat({ tableId, seatIndex });
              setSelectedTableId(tableId);
            }}
            onSelectTable={setSelectedTableId}
            onTableDragEnd={(tableId, x, y) => {
              updateTable.mutate({ planId, id: tableId, data: { x, y } });
            }}
          />
        )}
      </div>
    </div>
  );
}
