// ─── Event ────────────────────────────────────────────────────────────────────
// Mirrors the future `events` DB table exactly.
// startDate / endDate are ISO date strings (YYYY-MM-DD), no time component.
// startHour / endHour are 0-23 integers (e.g. 9 = 9am, 17 = 5pm).

export interface Event {
  id: string;
  name: string;
  startDate: string;       // "2025-06-16"
  endDate: string;         // "2025-06-20"
  startHour: number;       // 9
  endHour: number;         // 17
  slotSizeMinutes: number; // always 15 for now
  createdAt: string;
}

// ─── Participant ───────────────────────────────────────────────────────────────
// Mirrors the future `participants` DB table.
// slots is a Set<number> of slot indexes — the sparse availability representation.
// It does NOT contain unavailable slots. Only the slots the participant selected.

export interface Participant {
  id: string;
  eventId: string;
  displayName: string;
  editToken: string;       // nanoid, stored in localStorage
  slots: Set<number>;      // sparse: only AVAILABLE slot indexes
  createdAt: string;
}

// ─── Availability row ─────────────────────────────────────────────────────────
// This is the shape of a single row in the future `availability` DB table.
// We never store unavailable slots — only presence is recorded.

export interface AvailabilityRow {
  participantId: string;
  slotIndex: number;
}

// ─── Overlap map ──────────────────────────────────────────────────────────────
// Derived structure — never persisted.
// Maps slot_index → array of participant display names who are free at that slot.
// Used by HeatmapGrid to render intensity + tooltips.

export type OverlapMap = Map<number, string[]>;

// ─── Drag state ───────────────────────────────────────────────────────────────
// Lives in a useRef, never in useState.
// 'add' mode: dragging over unselected cells selects them.
// 'remove' mode: dragging over selected cells deselects them.

export interface DragState {
  active: boolean;
  mode: 'add' | 'remove';
  visitedSlots: Set<number>;
}

// ─── Slot position ────────────────────────────────────────────────────────────
// Result of decomposing a slot index into grid coordinates.
// dayIndex = column (0 = first day of event)
// slotInDay = row (0 = startHour:00)

export interface SlotPosition {
  dayIndex: number;
  slotInDay: number;
}

// ─── Event form values ────────────────────────────────────────────────────────
// Input shape for the creation form before an Event object is constructed.

export interface EventFormValues {
  name: string;
  startDate: string;
  endDate: string;
  startHour: number;
  endHour: number;
}


// ─── CSS module declaration (suppresses TS import errors for .css files) ──────
// This is a standard Next.js pattern.
