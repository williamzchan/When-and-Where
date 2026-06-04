import type { Participant, OverlapMap } from '@/types';

/**
 * Aggregate participant availability into an overlap map.
 *
 * Input:  array of participants, each with a sparse Set<number> of available slots
 * Output: Map<slotIndex, string[]> — who is free at each slot
 *
 * Only slots with at least one available participant appear in the map.
 * Slots with zero availability are absent (not stored as empty arrays).
 *
 * This is the core scheduling computation. It is intentionally simple:
 * no optimization, no scoring, no "best time" selection.
 * A human reads the heatmap and decides.
 */
export function buildOverlapMap(participants: Participant[]): OverlapMap {
  const map: OverlapMap = new Map();

  for (const participant of participants) {
    for (const slotIndex of participant.slots) {
      const existing = map.get(slotIndex);
      if (existing) {
        existing.push(participant.displayName);
      } else {
        map.set(slotIndex, [participant.displayName]);
      }
    }
  }

  return map;
}

/**
 * Get the overlap count for a single slot.
 * Returns 0 if no participants are available at that slot.
 */
export function overlapCount(overlapMap: OverlapMap, slotIndex: number): number {
  return overlapMap.get(slotIndex)?.length ?? 0;
}

/**
 * Get the names of participants available at a slot.
 * Returns empty array if none.
 */
export function participantsAtSlot(overlapMap: OverlapMap, slotIndex: number): string[] {
  return overlapMap.get(slotIndex) ?? [];
}

/**
 * Compute heatmap intensity as a 0–1 float.
 * 0 = nobody available, 1 = everyone available.
 *
 * Used to pick the background color of a heatmap cell.
 * Never returns NaN — if totalParticipants is 0, returns 0.
 */
export function heatmapIntensity(
  overlapMap: OverlapMap,
  slotIndex: number,
  totalParticipants: number,
): number {
  if (totalParticipants === 0) return 0;
  return overlapCount(overlapMap, slotIndex) / totalParticipants;
}

/**
 * Map a 0–1 intensity to a Tailwind background color class.
 * 5-step scale matching When2meet's visual language.
 *
 * 0       → no fill (white/transparent)
 * 0–0.25  → lightest blue
 * 0.25–0.5 → light blue
 * 0.5–0.75 → medium blue
 * 0.75–1  → dark blue
 * 1       → darkest blue (full overlap)
 */
export function intensityToColorClass(intensity: number): string {
  if (intensity === 0) return 'bg-white dark:bg-neutral-900';
  if (intensity <= 0.25) return 'bg-blue-100 dark:bg-blue-950';
  if (intensity <= 0.5)  return 'bg-blue-300 dark:bg-blue-800';
  if (intensity <= 0.75) return 'bg-blue-500 dark:bg-blue-600';
  if (intensity < 1)     return 'bg-blue-700 dark:bg-blue-400';
  return 'bg-blue-900 dark:bg-blue-200';
}

/**
 * Same scale but returns a CSS hex color string for cases where
 * Tailwind classes aren't available (e.g., inline styles, canvas).
 */
export function intensityToHex(intensity: number): string {
  if (intensity === 0)    return 'transparent';
  if (intensity <= 0.25)  return '#DBEAFE'; // blue-100
  if (intensity <= 0.5)   return '#93C5FD'; // blue-300
  if (intensity <= 0.75)  return '#3B82F6'; // blue-500
  if (intensity < 1)      return '#1D4ED8'; // blue-700
  return '#1E3A8A';                          // blue-900
}
