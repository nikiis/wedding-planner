"use client";

import { Group, Layer, Rect, Circle, Text, Stage } from "react-konva";
import { getSeatPositions } from "@/lib/seatingLayout";
import type { Guest, SeatingTable, SeatAssignment } from "@/lib/types";

interface SeatingCanvasProps {
  width: number;
  height: number;
  tables: SeatingTable[];
  assignments: SeatAssignment[];
  guestsById: Map<string, Guest>;
  selectedSeat: { tableId: string; seatIndex: number } | null;
  selectedTableId: string | null;
  onSelectSeat: (tableId: string, seatIndex: number) => void;
  onSelectTable: (tableId: string) => void;
  onTableDragEnd: (tableId: string, x: number, y: number) => void;
}

function guestLabel(guest?: Guest): string {
  if (!guest) return "";
  const parts = guest.name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 8);
  return `${parts[0]} ${parts[parts.length - 1].charAt(0)}.`;
}

export default function SeatingCanvas({
  width,
  height,
  tables,
  assignments,
  guestsById,
  selectedSeat,
  selectedTableId,
  onSelectSeat,
  onSelectTable,
  onTableDragEnd,
}: SeatingCanvasProps) {
  const assignmentMap = new Map(
    assignments.map((assignment) => [`${assignment.table_id}:${assignment.seat_index}`, assignment.guest_id]),
  );

  return (
    <Stage width={width} height={height} className="rounded-lg bg-stone-100">
      <Layer>
        {tables.map((table) => {
          const seatPositions = getSeatPositions(
            table.width,
            table.height,
            table.seats_per_side,
            table.end_seats ?? 0,
          );
          const isTableSelected = selectedTableId === table.id;
          const rotation = table.rotation ?? 0;
          const centerX = table.x + table.width / 2;
          const centerY = table.y + table.height / 2;

          return (
            <Group
              key={table.id}
              x={centerX}
              y={centerY}
              offsetX={table.width / 2}
              offsetY={table.height / 2}
              rotation={rotation}
              draggable
              onClick={() => onSelectTable(table.id)}
              onTap={() => onSelectTable(table.id)}
              onDragEnd={(event) => {
                const node = event.target;
                onTableDragEnd(
                  table.id,
                  node.x() - table.width / 2,
                  node.y() - table.height / 2,
                );
              }}
            >
              <Rect
                width={table.width}
                height={table.height}
                fill="#ffffff"
                stroke={isTableSelected ? "#e11d48" : "#78716c"}
                strokeWidth={isTableSelected ? 2 : 1.5}
                cornerRadius={8}
                shadowBlur={4}
                shadowOpacity={0.15}
              />
              <Text
                text={table.label}
                width={table.width}
                y={table.height / 2 - 8}
                align="center"
                fontSize={13}
                fontStyle="600"
                fill="#44403c"
                listening={false}
              />

              {seatPositions.map((seat) => {
                const guestId = assignmentMap.get(`${table.id}:${seat.index}`);
                const guest = guestId ? guestsById.get(guestId) : undefined;
                const isSelected =
                  selectedSeat?.tableId === table.id && selectedSeat.seatIndex === seat.index;
                const isFilled = Boolean(guest);

                return (
                  <Group
                    key={seat.index}
                    x={seat.x}
                    y={seat.y}
                    onClick={(event) => {
                      event.cancelBubble = true;
                      onSelectSeat(table.id, seat.index);
                    }}
                    onTap={(event) => {
                      event.cancelBubble = true;
                      onSelectSeat(table.id, seat.index);
                    }}
                  >
                    <Circle
                      radius={16}
                      fill={isFilled ? "#fecdd3" : "#f5f5f4"}
                      stroke={isSelected ? "#e11d48" : isFilled ? "#f43f5e" : "#a8a29e"}
                      strokeWidth={isSelected ? 3 : 1.5}
                    />
                    <Text
                      text={guest ? guestLabel(guest) : String(seat.index + 1)}
                      width={32}
                      x={-16}
                      y={-5}
                      align="center"
                      fontSize={9}
                      fill={isFilled ? "#881337" : "#78716c"}
                      listening={false}
                    />
                  </Group>
                );
              })}
            </Group>
          );
        })}
      </Layer>
    </Stage>
  );
}
