import { eq, sql } from 'drizzle-orm';
import { db } from './client';
import { events, participants, availability } from './schema';
import type { NewEvent, NewParticipant } from './schema';

// ─── Events ───────────────────────────────────────────────────────────────────

export async function createEvent(data: NewEvent) {
  await db.insert(events).values(data);
  return data;
}

export async function getEventById(id: string) {
  const result = await db
    .select()
    .from(events)
    .where(eq(events.id, id))
    .limit(1);
  return result[0] ?? null;
}

// ─── Participants ─────────────────────────────────────────────────────────────

export async function createParticipant(data: NewParticipant) {
  await db.insert(participants).values(data);
  return data;
}

export async function getParticipantsByEventId(eventId: string) {
  return db
    .select()
    .from(participants)
    .where(eq(participants.eventId, eventId));
}

// Lookup by edit_token — used to authorize availability writes.
// The token is the entire auth system for this app.
export async function getParticipantByToken(token: string) {
  const result = await db
    .select()
    .from(participants)
    .where(eq(participants.editToken, token))
    .limit(1);
  return result[0] ?? null;
}

// ─── Availability ─────────────────────────────────────────────────────────────

/**
 * Full replacement — the only write operation for availability.
 *
 * Deletes all existing rows for the participant, then inserts the new set.
 * Both operations run inside a single transaction so the availability state
 * is never partially written.
 *
 * slotIndexes is a number[] (serialized from Set<number> on the client).
 * Empty array = participant cleared all their availability.
 */
export async function bulkReplaceAvailability(
  participantId: string,
  slotIndexes: number[],
) {
  await db.transaction(async (tx) => {
    // 1. Delete all existing rows for this participant
    await tx
      .delete(availability)
      .where(eq(availability.participantId, participantId));

    // 2. Insert new rows — one per available slot
    // Skip the insert if the array is empty (participant cleared all slots)
    if (slotIndexes.length > 0) {
      await tx.insert(availability).values(
        slotIndexes.map((slotIndex) => ({ participantId, slotIndex })),
      );
    }
  });
}

/**
 * Get a single participant's availability as an array of slot indexes.
 * Used to restore a participant's selections when they return to the event.
 */
export async function getParticipantAvailability(participantId: string): Promise<number[]> {
  const rows = await db
    .select({ slotIndex: availability.slotIndex })
    .from(availability)
    .where(eq(availability.participantId, participantId));
  return rows.map((r) => r.slotIndex);
}

// ─── Overlap aggregation ──────────────────────────────────────────────────────

/**
 * The core heatmap query. Returns how many participants are available
 * at each slot index for a given event.
 *
 * Returns only slots that have at least one participant available.
 * Slots absent from the result have zero overlap — the frontend treats
 * missing entries as 0 when rendering the heatmap.
 *
 * SQL:
 *   SELECT a.slot_index, COUNT(*) as overlap_count
 *   FROM availability a
 *   JOIN participants p ON p.id = a.participant_id
 *   WHERE p.event_id = ?
 *   GROUP BY a.slot_index
 */
export async function getOverlapMap(
  eventId: string,
): Promise<{ slotIndex: number; count: number }[]> {
  const rows = await db
    .select({
      slotIndex: availability.slotIndex,
      count: sql<number>`COUNT(*)`.as('overlap_count'),
    })
    .from(availability)
    .innerJoin(participants, eq(participants.id, availability.participantId))
    .where(eq(participants.eventId, eventId))
    .groupBy(availability.slotIndex);

  return rows.map((r) => ({
    slotIndex: r.slotIndex,
    count: Number(r.count),
  }));
}

/**
 * Full event read — used by the polling endpoint GET /api/events/[id].
 * Returns everything the frontend needs to render the heatmap in one call:
 *   - event metadata
 *   - participant list (names only, no tokens)
 *   - overlap map (slot_index → count)
 *
 * This is the single consolidated read that the 4-second poll hits.
 */
export async function getEventWithOverlap(eventId: string) {
  const [event, eventParticipants, overlapRows] = await Promise.all([
    getEventById(eventId),
    getParticipantsByEventId(eventId),
    getOverlapMap(eventId),
  ]);

  if (!event) return null;

  // Strip edit_token from participants before sending to client
  const sanitizedParticipants = eventParticipants.map(({ editToken: _, ...p }) => p);

  // Convert overlap rows to a plain object for JSON serialization
  const overlapMap: Record<number, number> = {};
  for (const { slotIndex, count } of overlapRows) {
    overlapMap[slotIndex] = count;
  }

  return {
    event,
    participants: sanitizedParticipants,
    overlapMap,
  };
}
