import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core';

// ─── events ───────────────────────────────────────────────────────────────────
// One row per scheduling event. The slot math is fully derivable from these
// fields — no denormalized slot counts or time arrays stored here.

export const events = sqliteTable('events', {
  id:               text('id').primaryKey(),               // nanoid(10)
  name:             text('name').notNull(),
  startDate:        text('start_date').notNull(),          // "YYYY-MM-DD"
  endDate:          text('end_date').notNull(),            // "YYYY-MM-DD"
  visibleStartHour: integer('visible_start_hour').notNull(), // 9
  visibleEndHour:   integer('visible_end_hour').notNull(),   // 17
  slotSizeMinutes:  integer('slot_size_minutes').notNull().default(15),
  createdAt:        text('created_at').notNull(),
});

// ─── participants ─────────────────────────────────────────────────────────────
// One row per person who joins an event. No user accounts — just a display
// name and a secret edit_token that authorizes availability writes.
//
// Indexes:
//   event_id  — fast lookup of all participants for an event (GET /events/[id])
//   edit_token — fast lookup for token auth on availability writes

export const participants = sqliteTable('participants', {
  id:          text('id').primaryKey(),             // nanoid(10)
  eventId:     text('event_id').notNull().references(() => events.id),
  displayName: text('display_name').notNull(),
  editToken:   text('edit_token').notNull(),         // nanoid(21) — secret
  createdAt:   text('created_at').notNull(),
}, (t) => ({
  eventIdIdx:   index('participants_event_id_idx').on(t.eventId),
  editTokenIdx: index('participants_edit_token_idx').on(t.editToken),
}));

// ─── availability ─────────────────────────────────────────────────────────────
// One row per available slot per participant.
// SPARSE — only available slots are stored. Absence = unavailable.
// No `available` boolean column. Presence of a row IS the availability signal.
//
// Composite primary key (participant_id, slot_index):
//   - enforces uniqueness at the DB level — no duplicate rows possible
//   - makes bulk replace (DELETE + INSERT) safe and deterministic
//
// No created_at — it adds noise with no query value on this table.

export const availability = sqliteTable('availability', {
  participantId: text('participant_id').notNull().references(() => participants.id),
  slotIndex:     integer('slot_index').notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.participantId, t.slotIndex] }),
}));

// ─── TypeScript types inferred from schema ────────────────────────────────────
// These are used in queries.ts and route handlers. No manual type duplication.

export type Event       = typeof events.$inferSelect;
export type NewEvent    = typeof events.$inferInsert;
export type Participant = typeof participants.$inferSelect;
export type NewParticipant = typeof participants.$inferInsert;
export type Availability   = typeof availability.$inferSelect;
