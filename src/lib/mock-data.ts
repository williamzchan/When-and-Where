import type { Event, Participant } from '@/types';
import { positionToSlot } from './slots';

// ─── Mock event ───────────────────────────────────────────────────────────────
// A Mon–Fri week, 9am–5pm, 15-minute slots = 5 days × 32 slots = 160 total slots

export const MOCK_EVENT: Event = {
  id: 'mock-event-001',
  name: 'Team sync — week of June 16',
  startDate: '2025-06-16', // Monday
  endDate: '2025-06-20',   // Friday
  startHour: 9,
  endHour: 17,
  slotSizeMinutes: 15,
  createdAt: new Date().toISOString(),
};

// ─── Helper ───────────────────────────────────────────────────────────────────
// Build a Set<number> from human-readable (day, hour, minute) tuples.
// Makes mock data readable at a glance.

function makeSlots(event: Event, times: [day: number, hour: number, minute: number][]): Set<number> {
  const slots = new Set<number>();
  for (const [day, hour, minute] of times) {
    const slotInDay = ((hour - event.startHour) * 60 + minute) / event.slotSizeMinutes;
    const index = positionToSlot(event, day, slotInDay);
    slots.add(index);
  }
  return slots;
}

// ─── Mock participants ─────────────────────────────────────────────────────────
// 5 participants with realistic, overlapping availability patterns.
// Day 0 = Monday, Day 1 = Tuesday, etc.

export const MOCK_PARTICIPANTS: Participant[] = [
  {
    id: 'p-alice',
    eventId: MOCK_EVENT.id,
    displayName: 'Alice',
    editToken: 'tok-alice',
    createdAt: new Date().toISOString(),
    slots: makeSlots(MOCK_EVENT, [
      // Monday morning block
      [0, 9, 0], [0, 9, 15], [0, 9, 30], [0, 9, 45],
      [0, 10, 0], [0, 10, 15], [0, 10, 30], [0, 10, 45],
      // Tuesday afternoon
      [1, 14, 0], [1, 14, 15], [1, 14, 30], [1, 14, 45],
      [1, 15, 0], [1, 15, 15],
      // Wednesday all day
      [2, 9, 0], [2, 9, 15], [2, 9, 30], [2, 9, 45],
      [2, 10, 0], [2, 10, 15], [2, 11, 0], [2, 11, 15],
      [2, 14, 0], [2, 14, 15], [2, 14, 30],
      // Thursday morning
      [3, 9, 0], [3, 9, 15], [3, 9, 30],
      // Friday flexible
      [4, 10, 0], [4, 10, 15], [4, 10, 30], [4, 10, 45],
    ]),
  },
  {
    id: 'p-ben',
    eventId: MOCK_EVENT.id,
    displayName: 'Ben',
    editToken: 'tok-ben',
    createdAt: new Date().toISOString(),
    slots: makeSlots(MOCK_EVENT, [
      // Monday — only afternoon
      [0, 13, 0], [0, 13, 15], [0, 13, 30], [0, 13, 45],
      [0, 14, 0], [0, 14, 15],
      // Tuesday morning
      [1, 9, 0], [1, 9, 15], [1, 9, 30], [1, 9, 45],
      [1, 10, 0], [1, 10, 15], [1, 10, 30],
      // Wednesday overlap with Alice
      [2, 9, 0], [2, 9, 15], [2, 9, 30], [2, 9, 45],
      [2, 10, 0], [2, 10, 15],
      [2, 14, 0], [2, 14, 15], [2, 14, 30], [2, 14, 45],
      // Thursday afternoon
      [3, 14, 0], [3, 14, 15], [3, 14, 30], [3, 14, 45],
      [3, 15, 0], [3, 15, 15], [3, 15, 30],
      // Friday morning
      [4, 9, 0], [4, 9, 15], [4, 9, 30],
      [4, 10, 0], [4, 10, 15], [4, 10, 30],
    ]),
  },
  {
    id: 'p-carol',
    eventId: MOCK_EVENT.id,
    displayName: 'Carol',
    editToken: 'tok-carol',
    createdAt: new Date().toISOString(),
    slots: makeSlots(MOCK_EVENT, [
      // Monday — morning overlap with Alice
      [0, 9, 0], [0, 9, 15], [0, 9, 30], [0, 9, 45],
      [0, 10, 0],
      // Tuesday — full morning
      [1, 9, 0], [1, 9, 15], [1, 9, 30], [1, 9, 45],
      [1, 10, 0], [1, 10, 15], [1, 10, 30], [1, 10, 45],
      [1, 11, 0], [1, 11, 15],
      // Wednesday — big overlap day
      [2, 9, 0], [2, 9, 15], [2, 9, 30], [2, 9, 45],
      [2, 10, 0], [2, 10, 15], [2, 11, 0], [2, 11, 15],
      [2, 14, 0], [2, 14, 15], [2, 14, 30], [2, 14, 45],
      // Thursday — off
      // Friday afternoon
      [4, 13, 0], [4, 13, 15], [4, 13, 30], [4, 13, 45],
      [4, 14, 0], [4, 14, 15],
    ]),
  },
  {
    id: 'p-dan',
    eventId: MOCK_EVENT.id,
    displayName: 'Dan',
    editToken: 'tok-dan',
    createdAt: new Date().toISOString(),
    slots: makeSlots(MOCK_EVENT, [
      // Monday — afternoon only
      [0, 14, 0], [0, 14, 15], [0, 14, 30], [0, 14, 45],
      [0, 15, 0], [0, 15, 15], [0, 15, 30], [0, 15, 45],
      // Tuesday — morning
      [1, 9, 0], [1, 9, 15], [1, 9, 30],
      [1, 14, 0], [1, 14, 15], [1, 14, 30], [1, 14, 45],
      // Wednesday — joins the overlap
      [2, 9, 0], [2, 9, 15], [2, 9, 30], [2, 9, 45],
      [2, 10, 0], [2, 10, 15],
      [2, 14, 0], [2, 14, 15], [2, 14, 30],
      // Thursday — morning
      [3, 9, 0], [3, 9, 15], [3, 9, 30], [3, 9, 45],
      [3, 10, 0], [3, 10, 15],
      // Friday — morning
      [4, 9, 0], [4, 9, 15],
      [4, 10, 0], [4, 10, 15], [4, 10, 30], [4, 10, 45],
    ]),
  },
  {
    id: 'p-eve',
    eventId: MOCK_EVENT.id,
    displayName: 'Eve',
    editToken: 'tok-eve',
    createdAt: new Date().toISOString(),
    slots: makeSlots(MOCK_EVENT, [
      // Monday — mostly free
      [0, 9, 0], [0, 9, 15], [0, 9, 30], [0, 9, 45],
      [0, 10, 0], [0, 10, 15], [0, 10, 30], [0, 10, 45],
      [0, 11, 0], [0, 11, 15],
      [0, 14, 0], [0, 14, 15], [0, 14, 30],
      // Tuesday — light
      [1, 10, 0], [1, 10, 15],
      [1, 14, 0], [1, 14, 15],
      // Wednesday — the big meeting day
      [2, 9, 0], [2, 9, 15], [2, 9, 30], [2, 9, 45],
      [2, 10, 0], [2, 10, 15], [2, 11, 0], [2, 11, 15],
      [2, 13, 0], [2, 13, 15],
      [2, 14, 0], [2, 14, 15], [2, 14, 30], [2, 14, 45],
      // Thursday — afternoon
      [3, 14, 0], [3, 14, 15], [3, 14, 30], [3, 14, 45],
      // Friday — morning
      [4, 9, 0], [4, 9, 15], [4, 9, 30],
      [4, 10, 0], [4, 10, 15], [4, 10, 30], [4, 10, 45],
    ]),
  },
];

// ─── Convenience exports ──────────────────────────────────────────────────────

/**
 * Returns the mock event with a given ID.
 * In Sprint 1 we only have one mock event.
 * Sprint 2 replaces this with a DB fetch.
 */
export function getMockEvent(_id: string): Event {
  return MOCK_EVENT;
}

/**
 * Returns mock participants for a given event ID.
 * Sprint 2 replaces this with a DB fetch.
 */
export function getMockParticipants(_eventId: string): Participant[] {
  return MOCK_PARTICIPANTS;
}
