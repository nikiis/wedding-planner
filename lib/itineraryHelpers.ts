export function formatItineraryTime(time: string): string {
  const [hoursPart, minutesPart] = time.split(":");
  const hours = Number(hoursPart);
  const minutes = Number(minutesPart);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return time;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatItineraryTimeRange(startTime: string, endTime?: string): string {
  if (!endTime) return formatItineraryTime(startTime);
  return `${formatItineraryTime(startTime)} – ${formatItineraryTime(endTime)}`;
}

export function isValidItineraryTimeRange(startTime: string, endTime?: string): boolean {
  if (!startTime) return false;
  if (!endTime) return true;
  return endTime > startTime;
}
