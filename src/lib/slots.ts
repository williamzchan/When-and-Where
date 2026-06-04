import type { Event, SlotPosition } from '@/types';

// ─── Core derivations ─────────────────────────────────────────────────────────

/**
 * How many 15-minute slots fit in one day's visible window.
 * e.g. 9am–5pm = 8 hours = 32 slots
 */
export function slotsPerDay(event: Event): number {
  return (event.endHour - event.startHour) * (60 / event.slotSizeMinutes);
}

/**
 * How many days the event spans (inclusive).
 * e.g. Mon–Fri = 5 days
 */
export function numDays(event: Event): number {
  const start = new Date(event.startDate + 'T00:00:00');
  const end = new Date(event.endDate + 'T00:00:00');
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
}

/**
 * Total number of slots across the entire event.
 * This is the maximum slot index (exclusive upper bound).
 */
export function totalSlots(event: Event): number {
  return numDays(event) * slotsPerDay(event);
}

// ─── Index ↔ position ─────────────────────────────────────────────────────────

/**
 * Decompose a flat slot index into grid coordinates.
 *
 * slot 0  → { dayIndex: 0, slotInDay: 0 }  (Mon 9:00)
 * slot 1  → { dayIndex: 0, slotInDay: 1 }  (Mon 9:15)
 * slot 32 → { dayIndex: 1, slotInDay: 0 }  (Tue 9:00)  [for 8hr day]
 */
export function slotToPosition(event: Event, slotIndex: number): SlotPosition {
  const spd = slotsPerDay(event);
  return {
    dayIndex: Math.floor(slotIndex / spd),
    slotInDay: slotIndex % spd,
  };
}

/**
 * Compose a slot index from grid coordinates (inverse of slotToPosition).
 */
export function positionToSlot(event: Event, dayIndex: number, slotInDay: number): number {
  return dayIndex * slotsPerDay(event) + slotInDay;
}

// ─── Index → display ──────────────────────────────────────────────────────────

/**
 * Convert a slot index to a human-readable time string.
 * Returns "9:00 AM", "12:30 PM", etc.
 * Used for time labels and tooltips only — never stored.
 */
export function slotToTimeLabel(event: Event, slotIndex: number): string {
  const { slotInDay } = slotToPosition(event, slotIndex);
  const totalMinutes = event.startHour * 60 + slotInDay * event.slotSizeMinutes;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const period = hours < 12 ? 'AM' : 'PM';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  const displayMin = minutes.toString().padStart(2, '0');
  return `${displayHour}:${displayMin} ${period}`;
}

/**
 * Convert a slot index to a full Date object.
 * Useful for future calendar integrations or display needs.
 */
export function slotToDate(event: Event, slotIndex: number): Date {
  const { dayIndex, slotInDay } = slotToPosition(event, slotIndex);
  const base = new Date(event.startDate + 'T00:00:00');
  base.setDate(base.getDate() + dayIndex);
  base.setHours(event.startHour, slotInDay * event.slotSizeMinutes, 0, 0);
  return base;
}

// ─── Day labels ───────────────────────────────────────────────────────────────

/**
 * Get the display label for a day column.
 * Returns "Mon 6/16", "Tue 6/17", etc.
 */
export function dayLabel(event: Event, dayIndex: number): string {
  const date = new Date(event.startDate + 'T00:00:00');
  date.setDate(date.getDate() + dayIndex);
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${weekday} ${month}/${day}`;
}

/**
 * Get all day labels for the event. Used to render column headers.
 */
export function allDayLabels(event: Event): string[] {
  const n = numDays(event);
  return Array.from({ length: n }, (_, i) => dayLabel(event, i));
}

// ─── Time row labels ──────────────────────────────────────────────────────────

/**
 * Get time labels for the left-side time column.
 * Returns one label per slot in a day, but we only show on the hour for clarity.
 * e.g. ["9:00 AM", "", "", "", "10:00 AM", "", "", "", ...]
 */
export function timeRowLabels(event: Event): string[] {
  const spd = slotsPerDay(event);
  const slotsPerHour = 60 / event.slotSizeMinutes; // 4 for 15-min slots
  return Array.from({ length: spd }, (_, slotInDay) => {
    const isOnHour = slotInDay % slotsPerHour === 0;
    if (!isOnHour) return '';
    const totalMinutes = event.startHour * 60 + slotInDay * event.slotSizeMinutes;
    const hours = Math.floor(totalMinutes / 60);
    const period = hours < 12 ? 'AM' : 'PM';
    const displayHour = hours % 12 === 0 ? 12 : hours % 12;
    return `${displayHour}:00 ${period}`;
  });
}

// ─── Validation ───────────────────────────────────────────────────────────────

/**
 * Check whether a slot index is valid for the given event.
 * Guards against out-of-bounds indexes from drag operations.
 */
export function isValidSlot(event: Event, slotIndex: number): boolean {
  return slotIndex >= 0 && slotIndex < totalSlots(event);
}
