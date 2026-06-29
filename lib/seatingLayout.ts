export interface SeatPosition {
  index: number;
  x: number;
  y: number;
}

export const SEAT_OFFSET = 22;
export const SEAT_PITCH = 36;
export const CEREMONY_SEAT_RADIUS = 16;
export const CEREMONY_SEAT_SIZE = CEREMONY_SEAT_RADIUS * 2;
const MIN_TABLE_BODY = 28;

export interface TableSeatConfig {
  seatsPerSide: number;
  endSeats: number;
}

export function getTableDimensions(
  seatsPerSide: number,
  endSeats = 0,
): { width: number; height: number } {
  const longCount = Math.max(seatsPerSide, 1);
  const endCount = Math.max(endSeats, 0);

  const width =
    longCount <= 1
      ? SEAT_OFFSET * 2 + MIN_TABLE_BODY
      : SEAT_OFFSET * 2 + (longCount - 1) * SEAT_PITCH;

  const height =
    endCount <= 1
      ? SEAT_OFFSET * 2 + MIN_TABLE_BODY
      : SEAT_OFFSET * 2 + (endCount - 1) * SEAT_PITCH;

  return { width, height };
}

export function getSeatCount(seatsPerSide: number, endSeats = 0): number {
  const longSide = Math.max(seatsPerSide, 1);
  const ends = Math.max(endSeats, 0);
  return longSide * 2 + ends * 2;
}

export function seatAssignmentKey(tableId: string, seatIndex: number): string {
  return `${tableId}:${seatIndex}`;
}

function evenlySpaced(count: number, start: number, end: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [(start + end) / 2];
  const step = (end - start) / (count - 1);
  return Array.from({ length: count }, (_, index) => start + step * index);
}

export function getSeatPositions(
  tableWidth: number,
  tableHeight: number,
  seatsPerSide: number,
  endSeats = 0,
  seatOffset = SEAT_OFFSET,
): SeatPosition[] {
  const longCount = Math.max(seatsPerSide, 1);
  const endCount = Math.max(endSeats, 0);
  const positions: SeatPosition[] = [];
  let index = 0;

  const topXs = evenlySpaced(longCount, seatOffset, tableWidth - seatOffset);
  for (const x of topXs) {
    positions.push({ index: index++, x, y: -seatOffset });
  }

  const bottomXs = evenlySpaced(longCount, seatOffset, tableWidth - seatOffset);
  for (const x of bottomXs) {
    positions.push({ index: index++, x, y: tableHeight + seatOffset });
  }

  const leftYs = evenlySpaced(endCount, seatOffset, tableHeight - seatOffset);
  for (const y of leftYs) {
    positions.push({ index: index++, x: -seatOffset, y });
  }

  const rightYs = evenlySpaced(endCount, seatOffset, tableHeight - seatOffset);
  for (const y of rightYs) {
    positions.push({ index: index++, x: tableWidth + seatOffset, y });
  }

  return positions;
}
