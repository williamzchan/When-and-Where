'use client';

import { useState, useMemo } from 'react';
import { allDayLabels, slotsPerDay, positionToSlot, numDays, slotToTimeLabel } from '@/lib/slots';
import { buildOverlapMap, participantsAtSlot } from '@/lib/heatmap';
import { TimeLabels } from './TimeLabels';
import { HeatmapCell } from './GridCell';
import type { Event, Participant } from '@/types';

const CELL_HEIGHT = 14;

interface HeatmapGridProps {
  event: Event;
  participants: Participant[];
}

export function HeatmapGrid({ event, participants }: HeatmapGridProps) {
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);

  // Derived — recomputes only when participants changes
  const overlapMap = useMemo(() => buildOverlapMap(participants), [participants]);

  const days = numDays(event);
  const spd = slotsPerDay(event);
  const dayLabels = allDayLabels(event);
  const total = participants.length;

  // Tooltip data for the hovered slot
  const tooltipNames = hoveredSlot !== null
    ? participantsAtSlot(overlapMap, hoveredSlot)
    : [];
  const tooltipTime = hoveredSlot !== null
    ? slotToTimeLabel(event, hoveredSlot)
    : null;

  return (
    <div className="flex flex-col">
      <h3 className="text-sm font-medium text-gray-700 mb-2">Group availability</h3>

      <div className="flex gap-4 flex-wrap">
        {/* Grid */}
        <div className="flex overflow-x-auto pb-1">
          <TimeLabels event={event} cellHeight={CELL_HEIGHT} />

          <div className="flex border-l border-t border-gray-200 rounded-sm">
            {Array.from({ length: days }, (_, dayIndex) => (
              <div key={dayIndex} className="flex flex-col" style={{ minWidth: 36 }}>
                {/* Day header */}
                <div
                  style={{ height: 32 }}
                  className="flex items-center justify-center border-b border-r border-gray-200 bg-gray-50"
                >
                  <span className="text-[10px] font-medium text-gray-500 leading-none text-center px-0.5">
                    <span className="block">{dayLabels[dayIndex].split(' ')[0]}</span>
                    <span className="block text-gray-400">{dayLabels[dayIndex].split(' ')[1]}</span>
                  </span>
                </div>

                {/* Cells */}
                {Array.from({ length: spd }, (_, slotInDay) => {
                  const slotIndex = positionToSlot(event, dayIndex, slotInDay);
                  const count = overlapMap.get(slotIndex)?.length ?? 0;
                  const names = overlapMap.get(slotIndex) ?? [];
                  return (
                    <HeatmapCell
                      key={slotIndex}
                      slotIndex={slotIndex}
                      count={count}
                      totalParticipants={total}
                      names={names}
                      cellHeight={CELL_HEIGHT}
                      onHover={setHoveredSlot}
                      isHighlighted={hoveredSlot === slotIndex}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Tooltip panel — shows who&apos;s free at the hovered slot */}
        <div className="w-44 shrink-0">
          {hoveredSlot !== null ? (
            <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
              <p className="text-xs font-medium text-gray-700 mb-1">{tooltipTime}</p>
              {tooltipNames.length > 0 ? (
                <>
                  <p className="text-[11px] text-gray-400 mb-1.5">
                    {tooltipNames.length} of {total} available
                  </p>
                  <ul className="space-y-0.5">
                    {tooltipNames.map(name => (
                      <li key={name} className="text-xs text-gray-700 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                        {name}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-[11px] text-gray-400">Nobody available</p>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-gray-200 p-3">
              <p className="text-[11px] text-gray-400">
                Hover a slot to see who&apos;s free
              </p>
            </div>
          )}

          {/* Legend */}
          <div className="mt-3 flex items-center gap-1.5">
            <span className="text-[10px] text-gray-400">0</span>
            {['bg-blue-100', 'bg-blue-300', 'bg-blue-500', 'bg-blue-700', 'bg-blue-900'].map(c => (
              <div key={c} className={`w-4 h-3 rounded-sm ${c}`} />
            ))}
            <span className="text-[10px] text-gray-400">{total}</span>
          </div>
          <p className="mt-0.5 text-[10px] text-gray-400">people available</p>
        </div>
      </div>
    </div>
  );
}
