"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import {
  useAddSeatingRoom,
  useDeleteSeatingRoom,
  useRenameSeatingRoom,
  useSeatingRooms,
} from "@/features/seating/queries";
import type { SeatingRoom } from "@/lib/types";

interface ReceptionRoomTabsProps {
  planId: string;
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string) => void;
}

export default function ReceptionRoomTabs({
  planId,
  selectedRoomId,
  onSelectRoom,
}: ReceptionRoomTabsProps) {
  const { data: rooms = [], isLoading } = useSeatingRooms(planId);
  const addRoom = useAddSeatingRoom();
  const renameRoom = useRenameSeatingRoom();
  const deleteRoom = useDeleteSeatingRoom();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (rooms.length === 0) return;
    if (!selectedRoomId || !rooms.some((room) => room.id === selectedRoomId)) {
      onSelectRoom(rooms[0].id);
    }
  }, [rooms, selectedRoomId, onSelectRoom]);

  const startRename = (room: SeatingRoom) => {
    setEditingId(room.id);
    setEditName(room.name);
    setError(null);
  };

  const commitRename = async () => {
    if (!editingId) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setError("Room name is required.");
      return;
    }
    try {
      await renameRoom.mutateAsync({ planId, id: editingId, name: trimmed });
      setEditingId(null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not rename room.");
    }
  };

  const handleAdd = async () => {
    setError(null);
    try {
      const room = await addRoom.mutateAsync({ planId });
      onSelectRoom(room.id);
      startRename(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add room.");
    }
  };

  const handleDelete = async (room: SeatingRoom) => {
    if (rooms.length <= 1) {
      setError("Keep at least one room.");
      return;
    }
    const confirmed = window.confirm(
      `Delete “${room.name}” and all of its tables? This cannot be undone.`,
    );
    if (!confirmed) return;

    setError(null);
    try {
      await deleteRoom.mutateAsync({ planId, id: room.id });
      if (selectedRoomId === room.id) {
        const next = rooms.find((r) => r.id !== room.id);
        if (next) onSelectRoom(next.id);
      }
      if (editingId === room.id) setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete room.");
    }
  };

  if (isLoading) {
    return <p className="text-sm text-stone-500">Loading rooms…</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <nav className="flex flex-wrap gap-1" aria-label="Reception rooms">
          {rooms.map((room) => {
            const selected = room.id === selectedRoomId;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelectRoom(room.id)}
                onDoubleClick={() => startRename(room)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  selected
                    ? "bg-rose-100 text-rose-800"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-800"
                }`}
                title="Double-click to rename"
              >
                {room.name}
              </button>
            );
          })}
        </nav>
        <Button
          type="button"
          variant="secondary"
          className="!px-3 !py-1.5 text-sm"
          onClick={handleAdd}
          disabled={addRoom.isPending}
        >
          Add room
        </Button>
      </div>

      {editingId && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
          <div className="min-w-[12rem] flex-1">
            <label htmlFor="room-name-edit" className="mb-1 block text-xs font-medium text-stone-600">
              Room name
            </label>
            <Input
              id="room-name-edit"
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void commitRename();
                }
                if (event.key === "Escape") {
                  setEditingId(null);
                  setError(null);
                }
              }}
              autoFocus
            />
          </div>
          <Button type="button" onClick={() => void commitRename()} disabled={renameRoom.isPending}>
            Save
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setEditingId(null);
              setError(null);
            }}
          >
            Cancel
          </Button>
          {rooms.length > 1 && (
            <Button
              type="button"
              variant="secondary"
              className="text-rose-700"
              onClick={() => {
                const room = rooms.find((r) => r.id === editingId);
                if (room) void handleDelete(room);
              }}
              disabled={deleteRoom.isPending}
            >
              Delete room
            </Button>
          )}
        </div>
      )}

      {error && <p className="text-sm text-rose-600">{error}</p>}
    </div>
  );
}
