"use client";

import { Circle, Group, Layer, Rect, Text, Stage } from "react-konva";
import { CEREMONY_SEAT_RADIUS } from "@/lib/seatingLayout";
import type { Guest, SeatingTable, SeatAssignment } from "@/lib/types";

interface CeremonySeatingCanvasProps {
  width: number;
  height: number;
  seats: SeatingTable[];
  assignments: SeatAssignment[];
  guestsById: Map<string, Guest>;
  selectedSeatId: string | null;
  onSelectSeat: (seatId: string) => void;
  onSeatDragEnd: (seatId: string, x: number, y: number) => void;
}

function guestLabel(guest?: Guest): string {
  if (!guest) return "";
  const parts = guest.name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 8);
  return `${parts[0]} ${parts[parts.length - 1].charAt(0)}.`;
}

export default function CeremonySeatingCanvas({
  width,
  height,
  seats,
  assignments,
  guestsById,
  selectedSeatId,
  onSelectSeat,
  onSeatDragEnd,
}: CeremonySeatingCanvasProps) {
  const assignmentBySeatId = new Map(
    assignments.filter((assignment) => assignment.seat_index === 0).map((assignment) => [assignment.table_id, assignment.guest_id]),
  );

  return (
    <Stage width={width} height={height} className="rounded-lg bg-stone-100">
      <Layer>
        <Rect
          x={width / 2 - 60}
          y={height - 48}
          width={120}
          height={24}
          fill="#e7e5e4"
          stroke="#a8a29e"
          strokeWidth={1}
          cornerRadius={4}
          listening={false}
        />
        <Text
          text="Altar"
          x={width / 2 - 60}
          y={height - 42}
          width={120}
          align="center"
          fontSize={11}
          fill="#78716c"
          listening={false}
        />

        {seats.map((seat, index) => {
          const guestId = assignmentBySeatId.get(seat.id);
          const guest = guestId ? guestsById.get(guestId) : undefined;
          const isSelected = selectedSeatId === seat.id;
          const isFilled = Boolean(guest);

          return (
            <Group
              key={seat.id}
              x={seat.x + CEREMONY_SEAT_RADIUS}
              y={seat.y + CEREMONY_SEAT_RADIUS}
              draggable
              onClick={() => onSelectSeat(seat.id)}
              onTap={() => onSelectSeat(seat.id)}
              onDragEnd={(event) => {
                const node = event.target;
                onSeatDragEnd(
                  seat.id,
                  node.x() - CEREMONY_SEAT_RADIUS,
                  node.y() - CEREMONY_SEAT_RADIUS,
                );
              }}
            >
              <Circle
                radius={CEREMONY_SEAT_RADIUS}
                fill={isFilled ? "#fecdd3" : "#f5f5f4"}
                stroke={isSelected ? "#e11d48" : isFilled ? "#f43f5e" : "#a8a29e"}
                strokeWidth={isSelected ? 3 : 1.5}
                shadowBlur={isSelected ? 6 : 2}
                shadowOpacity={0.2}
              />
              <Text
                text={guest ? guestLabel(guest) : String(index + 1)}
                width={CEREMONY_SEAT_RADIUS * 2}
                x={-CEREMONY_SEAT_RADIUS}
                y={-5}
                align="center"
                fontSize={9}
                fill={isFilled ? "#881337" : "#78716c"}
                listening={false}
              />
            </Group>
          );
        })}
      </Layer>
    </Stage>
  );
}
