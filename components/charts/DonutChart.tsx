interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  segments: DonutSegment[];
  centerLabel: string;
  centerSubLabel?: string;
  centerTitle?: string;
  size?: number;
}

function buildConicGradient(segments: DonutSegment[], total: number): string {
  if (total === 0) return "#e7e5e4";

  let cumulative = 0;
  const stops = segments
    .filter((segment) => segment.value > 0)
    .map((segment) => {
      const start = cumulative;
      cumulative += (segment.value / total) * 100;
      return `${segment.color} ${start}% ${cumulative}%`;
    });

  return stops.length > 0 ? stops.join(", ") : "#e7e5e4";
}

export default function DonutChart({
  segments,
  centerLabel,
  centerSubLabel,
  centerTitle,
  size = 128,
}: DonutChartProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const holeSize = Math.round(size * 0.625);
  const centerLabelClass =
    centerLabel.length > 6 ? "text-base leading-none" : centerLabel.length > 4 ? "text-lg leading-none" : "text-2xl leading-none";

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        className="h-full w-full rounded-full"
        style={{ background: `conic-gradient(${buildConicGradient(segments, total)})` }}
        role="img"
        aria-label={segments.map((segment) => `${segment.label}: ${segment.value}`).join(", ")}
      />
      <div
        className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-white px-1 text-center shadow-inner"
        style={{ width: holeSize, height: holeSize }}
        title={centerTitle}
      >
        <span className={`max-w-full truncate font-semibold tabular-nums text-stone-900 ${centerLabelClass}`}>
          {centerLabel}
        </span>
        {centerSubLabel && (
          <span className="mt-0.5 max-w-full truncate text-[10px] leading-tight text-stone-500">
            {centerSubLabel}
          </span>
        )}
      </div>
    </div>
  );
}

export type { DonutSegment };
