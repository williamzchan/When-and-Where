/**
 * Slot math tests — run with: npx tsx src/lib/slots.test.ts
 * No test framework needed. Plain assertions with descriptive errors.
 */

import {
  slotsPerDay,
  numDays,
  totalSlots,
  slotToPosition,
  positionToSlot,
  slotToTimeLabel,
  timeRowLabels,
  allDayLabels,
  isValidSlot,
} from './slots';
import type { Event } from '@/types';

// ─── Test event ───────────────────────────────────────────────────────────────
const EVENT: Event = {
  id: 'test',
  name: 'Test event',
  startDate: '2025-06-16', // Monday
  endDate: '2025-06-20',   // Friday
  startHour: 9,
  endHour: 17,
  slotSizeMinutes: 15,
  createdAt: '',
};

// ─── Tiny assertion helper ────────────────────────────────────────────────────
let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

function assertEqual<T>(actual: T, expected: T, message: string) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    console.error(`    expected: ${JSON.stringify(expected)}`);
    console.error(`    actual:   ${JSON.stringify(actual)}`);
    failed++;
  }
}

// ─── Tests ────────────────────────────────────────────────────────────────────

console.log('\n─── slotsPerDay ───');
assertEqual(slotsPerDay(EVENT), 32, '9am–5pm = 8 hours × 4 = 32 slots/day');
assertEqual(slotsPerDay({ ...EVENT, startHour: 8, endHour: 20 }), 48, '8am–8pm = 12 hours × 4 = 48');
assertEqual(slotsPerDay({ ...EVENT, startHour: 12, endHour: 13 }), 4, '12–1pm = 1 hour × 4 = 4');

console.log('\n─── numDays ───');
assertEqual(numDays(EVENT), 5, 'Mon–Fri = 5 days');
assertEqual(numDays({ ...EVENT, startDate: '2025-06-16', endDate: '2025-06-16' }), 1, 'Same day = 1');
assertEqual(numDays({ ...EVENT, startDate: '2025-06-16', endDate: '2025-06-23' }), 8, '8-day span');

console.log('\n─── totalSlots ───');
assertEqual(totalSlots(EVENT), 160, '5 days × 32 slots = 160 total');

console.log('\n─── slotToPosition ───');
assertEqual(slotToPosition(EVENT, 0),  { dayIndex: 0, slotInDay: 0 },  'slot 0 = Mon slot 0');
assertEqual(slotToPosition(EVENT, 1),  { dayIndex: 0, slotInDay: 1 },  'slot 1 = Mon slot 1');
assertEqual(slotToPosition(EVENT, 31), { dayIndex: 0, slotInDay: 31 }, 'slot 31 = Mon last slot');
assertEqual(slotToPosition(EVENT, 32), { dayIndex: 1, slotInDay: 0 },  'slot 32 = Tue first slot');
assertEqual(slotToPosition(EVENT, 33), { dayIndex: 1, slotInDay: 1 },  'slot 33 = Tue slot 1');
assertEqual(slotToPosition(EVENT, 159), { dayIndex: 4, slotInDay: 31 }, 'slot 159 = Fri last slot');

console.log('\n─── positionToSlot (round-trip) ───');
for (const idx of [0, 1, 31, 32, 33, 100, 159]) {
  const pos = slotToPosition(EVENT, idx);
  const back = positionToSlot(EVENT, pos.dayIndex, pos.slotInDay);
  assertEqual(back, idx, `round-trip slot ${idx}`);
}

console.log('\n─── slotToTimeLabel ───');
// slot 0 = day 0, slotInDay 0 → 9:00 AM
assertEqual(slotToTimeLabel(EVENT, 0),  '9:00 AM',  'slot 0 = 9:00 AM');
// slot 1 = slotInDay 1 → 9:15 AM
assertEqual(slotToTimeLabel(EVENT, 1),  '9:15 AM',  'slot 1 = 9:15 AM');
// slot 4 = slotInDay 4 → 10:00 AM
assertEqual(slotToTimeLabel(EVENT, 4),  '10:00 AM', 'slot 4 = 10:00 AM');
// slotInDay for 12pm = (12-9)*4 = 12
assertEqual(slotToTimeLabel(EVENT, 12), '12:00 PM', 'slot 12 = 12:00 PM');
// slotInDay for 1pm = (13-9)*4 = 16
assertEqual(slotToTimeLabel(EVENT, 16), '1:00 PM',  'slot 16 = 1:00 PM');
// slotInDay for 4:45pm = (16-9)*4+3 = 31
assertEqual(slotToTimeLabel(EVENT, 31), '4:45 PM',  'slot 31 = 4:45 PM (last of day)');
// slot 32 = Tue 9:00 AM (same time, next day)
assertEqual(slotToTimeLabel(EVENT, 32), '9:00 AM',  'slot 32 = Tue 9:00 AM');

console.log('\n─── timeRowLabels ───');
const labels = timeRowLabels(EVENT);
assertEqual(labels.length, 32, 'One label per slot in day = 32');
assertEqual(labels[0],  '9:00 AM',  'first label = 9:00 AM');
assertEqual(labels[1],  '',         'second label = empty (not on hour)');
assertEqual(labels[2],  '',         'third label = empty');
assertEqual(labels[3],  '',         'fourth label = empty');
assertEqual(labels[4],  '10:00 AM', 'fifth label = 10:00 AM (on hour)');
assertEqual(labels[28], '4:00 PM',  'label[28] = 4:00 PM');
assertEqual(labels[31], '',         'label[31] = empty (4:45)');

console.log('\n─── allDayLabels ───');
const days = allDayLabels(EVENT);
assertEqual(days.length, 5, '5 day labels');
assert(days[0].startsWith('Mon'), 'day 0 starts with Mon');
assert(days[4].startsWith('Fri'), 'day 4 starts with Fri');

console.log('\n─── isValidSlot ───');
assert(isValidSlot(EVENT, 0),   'slot 0 is valid');
assert(isValidSlot(EVENT, 159), 'slot 159 is valid (last)');
assert(!isValidSlot(EVENT, 160), 'slot 160 is invalid (out of bounds)');
assert(!isValidSlot(EVENT, -1),  'slot -1 is invalid');

// ─── Summary ──────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(40)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.error('TESTS FAILED');
  process.exit(1);
} else {
  console.log('All tests passed.');
}
