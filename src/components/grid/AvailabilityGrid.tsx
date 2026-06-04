'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { allDayLabels, slotsPerDay, positionToSlot, numDays } from '@/lib/slots';
import { TimeLabels } from './TimeLabels';
import { AvailabilityCell } from './GridCell';
import type { Event, DragState } from '@/types';

// ─── Constants ────────────────────────────────────────────────────────────────

const CELL_HEIGHT = 14; // px — compact, matching When2meet density

// ─── Props ────────────────────────────────────────────────────────────────────

interface AvailabilityGridProps {
  event: Event;
  selectedSlots: Set<number>;
  onChange: (slots: Set<number>) => void;
  disabled?: boolean; // true before name is entered
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AvailabilityGrid({
  event,
  selectedSlots,
  onChange,
  disabled = false,
}: AvailabilityGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  // Drag state lives in a ref — never causes rerenders during drag
  const dragRef = useRef<DragState>({
    active: false,
    mode: 'add',
    visitedSlots: new Set(),
  });

  // pendingSlots mirrors the visual state during drag.
  // We use a ref here too — we manipulate DOM directly during drag,
  // then commit to React state once on pointerup.
  const pendingRef = useRef<Set<number>>(new Set(selectedSlots));

  // Keep pendingRef in sync when selectedSlots changes from outside
  useEffect(() => {
    pendingRef.current = new Set(selectedSlots);
  }, [selectedSlots]);

  const days = numDays(event);
  const spd = slotsPerDay(event);

  // ─── Hit testing ────────────────────────────────────────────────────────────
  // Given a pointer event, find which slot index was touched.
  // We read data-slot from the element under the pointer.
  // This is O(1) — no iteration, no math at interaction time.

  function slotFromPointer(e: React.PointerEvent | PointerEvent): number | null {
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target) return null;
    const slotAttr = (target as HTMLElement).dataset?.slot;
    if (slotAttr === undefined) return null;
    const slot = Number(slotAttr);
    return isNaN(slot) ? null : slot;
  }

  // ─── Direct DOM feedback during drag ────────────────────────────────────────
  // Instead of setState on every cell, we toggle a CSS class directly.
  // This is the key to smooth dragging — zero React overhead mid-drag.

  function applyVisualState(slotIndex: number, active: boolean) {
    const el = gridRef.current?.querySelector(`[data-slot="${slotIndex}"]`);
    if (!el) return;
    if (active) {
      el.classList.remove('bg-white', 'hover:bg-green-50');
      el.classList.add('bg-green-400');
    } else {
      el.classList.remove('bg-green-400');
      el.classList.add('bg-white', 'hover:bg-green-50');
    }
  }

  // ─── Pointer handlers ────────────────────────────────────────────────────────

  function handlePointerDown(e: React.PointerEvent) {
    if (disabled) return;
    if (e.button !== 0) return; // left click only

    const slot = slotFromPointer(e);
    if (slot === null) return;

    // Capture pointer so events keep firing even if cursor leaves the grid
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    // Mode: if cell is currently selected → erase. Otherwise → paint.
    const mode: DragState['mode'] = pendingRef.current.has(slot) ? 'remove' : 'add';

    dragRef.current = {
      active: true,
      mode,
      visitedSlots: new Set([slot]),
    };

    // Apply first cell immediately
    if (mode === 'add') {
      pendingRef.current.add(slot);
    } else {
      pendingRef.current.delete(slot);
    }
    applyVisualState(slot, mode === 'add');

    e.preventDefault(); // prevent text selection
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragRef.current.active) return;

    const slot = slotFromPointer(e);
    if (slot === null) return;

    // Skip already-visited slots — prevents toggling back and forth
    if (dragRef.current.visitedSlots.has(slot)) return;
    dragRef.current.visitedSlots.add(slot);

    const { mode } = dragRef.current;

    if (mode === 'add') {
      pendingRef.current.add(slot);
    } else {
      pendingRef.current.delete(slot);
    }

    applyVisualState(slot, mode === 'add');
  }

  function handlePointerUp() {
    if (!dragRef.current.active) return;

    dragRef.current.active = false;
    dragRef.current.visitedSlots.clear();

    // Single React setState call for the entire drag — one rerender
    onChange(new Set(pendingRef.current));
  }

  // Handle pointer cancel (e.g. stylus lift, interrupted gesture)
  function handlePointerCancel() {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    dragRef.current.visitedSlots.clear();
    onChange(new Set(pendingRef.current));
  }

  // ─── Column rendering ────────────────────────────────────────────────────────

  const dayLabels = allDayLabels(event);

  return (
    <div className="flex flex-col">
      <h3 className="text-sm font-medium text-gray-700 mb-2">Your availability</h3>

      <div className="flex overflow-x-auto pb-1">
        {/* Time labels column */}
        <TimeLabels event={event} cellHeight={CELL_HEIGHT} />

        {/* Grid body */}
        <div
          ref={gridRef}
          className={`
            flex border-l border-t border-gray-200 rounded-sm
            no-select touch-none
            ${disabled ? 'opacity-50 pointer-events-none' : ''}
          `}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          {Array.from({ length: days }, (_, dayIndex) => (
            <div key={dayIndex} className="flex flex-col" style={{ minWidth: 36 }}>
              {/* Day header */}
              <div
                style={{ height: 32 }}
                className="flex items-center justify-center border-b border-r border-gray-200 bg-gray-50"
              >
                <span className="text-[10px] font-medium text-gray-500 leading-none text-center px-0.5">
                  {formatDayLabel(dayLabels[dayIndex])}
                </span>
              </div>

              {/* Cells for this day */}
              {Array.from({ length: spd }, (_, slotInDay) => {
                const slotIndex = positionToSlot(event, dayIndex, slotInDay);
                return (
                  <AvailabilityCell
                    key={slotIndex}
                    slotIndex={slotIndex}
                    isSelected={selectedSlots.has(slotIndex)}
                    cellHeight={CELL_HEIGHT}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Hint */}
      {!disabled && (
        <p className="mt-2 text-[11px] text-gray-400">
          Click and drag to mark your available times
        </p>
      )}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

// "Mon 6/16" → two lines: "Mon" + "6/16" for compact headers
function formatDayLabel(label: string): React.ReactNode {
  const [weekday, date] = label.split(' ');
  return (
    <>
      <span className="block">{weekday}</span>
      <span className="block text-gray-400">{date}</span>
    </>
  );
}
