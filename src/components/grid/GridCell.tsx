import { memo } from 'react';

// ─── Availability grid cell ───────────────────────────────────────────────────

interface AvailabilityCellProps {
  slotIndex: number;
  isSelected: boolean;
  cellHeight: number;
  // data-slot is set via the parent container's data attributes for hit-testing
}

/**
 * A single cell in the personal availability grid.
 *
 * React.memo is critical here — with 160+ cells, we cannot afford to rerender
 * all cells on every drag event. Each cell only rerenders when its own
 * isSelected state changes.
 *
 * Visual feedback during drag is handled by direct DOM classList manipulation
 * in AvailabilityGrid — this component only reflects committed React state.
 */
export const AvailabilityCell = memo(function AvailabilityCell({
  slotIndex,
  isSelected,
  cellHeight,
}: AvailabilityCellProps) {
  return (
    <div
      data-slot={slotIndex}
      style={{ height: cellHeight }}
      className={`
        grid-cell w-full border-b border-r border-gray-200 cursor-crosshair
        ${isSelected
          ? 'bg-green-400 hover:bg-green-300'
          : 'bg-white hover:bg-green-50'
        }
      `}
    />
  );
});

// ─── Heatmap cell ─────────────────────────────────────────────────────────────

interface HeatmapCellProps {
  slotIndex: number;
  count: number;             // number of participants available
  totalParticipants: number;
  names: string[];           // who is available — used for tooltip
  cellHeight: number;
  onHover: (slotIndex: number | null) => void;
  isHighlighted: boolean;    // true when this slot is being hovered
}

/**
 * A single cell in the group heatmap grid.
 * Read-only — no drag interaction.
 * Color is derived from count/totalParticipants intensity.
 */
export const HeatmapCell = memo(function HeatmapCell({
  slotIndex,
  count,
  totalParticipants,
  cellHeight,
  onHover,
  isHighlighted,
}: HeatmapCellProps) {
  const intensity = totalParticipants > 0 ? count / totalParticipants : 0;
  const bg = intensityToBg(intensity, isHighlighted);

  return (
    <div
      data-slot={slotIndex}
      style={{ height: cellHeight }}
      className={`grid-cell w-full border-b border-r border-gray-200 cursor-default ${bg}`}
      onMouseEnter={() => onHover(slotIndex)}
      onMouseLeave={() => onHover(null)}
    />
  );
});

// ─── Intensity → Tailwind bg ──────────────────────────────────────────────────
// 5-step scale. When highlighted, step up one shade for the hover ring effect.

function intensityToBg(intensity: number, highlighted: boolean): string {
  if (intensity === 0) return highlighted ? 'bg-gray-100' : 'bg-white';

  // Map to 1–5 step
  let step: 1 | 2 | 3 | 4 | 5;
  if (intensity <= 0.2)       step = 1;
  else if (intensity <= 0.4)  step = 2;
  else if (intensity <= 0.6)  step = 3;
  else if (intensity <= 0.8)  step = 4;
  else                        step = 5;

  // Nudge up on hover
  if (highlighted && step < 5) step = (step + 1) as 2 | 3 | 4 | 5;

  const map: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: 'bg-blue-100',
    2: 'bg-blue-300',
    3: 'bg-blue-500',
    4: 'bg-blue-700',
    5: 'bg-blue-900',
  };

  return map[step];
}
