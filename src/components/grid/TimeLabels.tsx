import { timeRowLabels } from '@/lib/slots';
import type { Event } from '@/types';

interface TimeLabelsProps {
  event: Event;
  cellHeight: number; // px height of each cell row
}

export function TimeLabels({ event, cellHeight }: TimeLabelsProps) {
  const labels = timeRowLabels(event);

  return (
    <div className="flex flex-col shrink-0 select-none" style={{ width: 52 }}>
      {/* Spacer matching the day-header row */}
      <div style={{ height: 32 }} />

      {labels.map((label, i) => (
        <div
          key={i}
          style={{ height: cellHeight }}
          className="flex items-start justify-end pr-2"
        >
          {label && (
            <span className="text-[10px] leading-none text-gray-400 -translate-y-[1px]">
              {label}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
