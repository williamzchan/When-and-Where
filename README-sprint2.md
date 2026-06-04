# When — A Lightweight When2meet Clone
### Sprint 2: Backend + Persistence

---

## What is this?

Sprint 2 wires the backend to everything built in Sprint 1. The frontend interaction model, grids, and heatmap remain exactly the same — the only thing that changes is where data comes from. Mock data and browser storage are replaced with a real database and four API endpoints.

By the end of Sprint 2, a user can:

- Create an event that persists in a real database
- Share the event URL with anyone — participants can join from separate devices
- Enter a display name and receive a private edit token
- Mark availability on the grid — saved to the database on every drag
- See other participants' availability update live via polling every 4 seconds
- Return to an event and have their name and selections restored automatically

---

## What changed from Sprint 1

| Sprint 1 | Sprint 2 |
|---|---|
| Event stored in `sessionStorage` | `POST /api/events` → Turso DB |
| Participants from `mock-data.ts` | `GET /api/events/[id]` → real DB rows |
| Slots saved to `localStorage` only | `PUT /api/events/[id]/availability` → DB transaction |
| Name stored in `localStorage` only | `POST /api/events/[id]/join` → returns `editToken` |
| No real-time updates | Polls `GET /api/events/[id]` every 4 seconds |

The component tree, slot indexing system, drag logic, and all UI are unchanged.

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| API | Next.js Route Handlers | Same repo as frontend, zero extra deployment |
| Database | Turso (hosted SQLite) | Free tier, serverless-native, edge-compatible |
| ORM | Drizzle ORM | Lightweight, TypeScript-first, no magic |
| ID generation | nanoid | Short unguessable IDs for events and tokens |

---

## Prerequisites

Everything from Sprint 1, plus:

- A **Turso account** for production — [turso.tech](https://turso.tech) (free tier is generous)
- For **local development** you do not need a Turso account — a local SQLite file works identically

---

## Step-by-Step Setup

### Step 1 — Complete Sprint 1 setup first

Make sure you have the Sprint 1 frontend running locally before adding Sprint 2. The backend builds on top of the same Next.js project — there is no separate server.

### Step 2 — Install the new dependencies

From inside your `when/` project folder:

```bash
npm install @libsql/client drizzle-orm
npm install --save-dev drizzle-kit
```

- `@libsql/client` — the Turso/SQLite driver
- `drizzle-orm` — the ORM that talks to the database
- `drizzle-kit` — the CLI tool that creates and manages your database tables

### Step 3 — Copy the new source files

Copy these new files and folders from Sprint 2 into your project, keeping the same paths:

```
src/
├── db/
│   ├── schema.ts        ← NEW
│   ├── client.ts        ← NEW
│   └── queries.ts       ← NEW
├── lib/
│   └── validate.ts      ← NEW
├── app/
│   ├── api/
│   │   └── events/
│   │       ├── route.ts                     ← NEW
│   │       └── [id]/
│   │           ├── route.ts                 ← NEW
│   │           ├── join/route.ts            ← NEW
│   │           └── availability/route.ts    ← NEW
│   └── event/[id]/
│       └── page.tsx     ← REPLACED (wired to real API)
└── components/
    └── event-form/
        └── EventForm.tsx  ← REPLACED (wired to real API)
drizzle.config.ts          ← NEW (in project root)
```

### Step 4 — Configure your environment variables

Copy the example env file:

```bash
cp .env.local.example .env.local
```

For **local development**, the defaults already work — no changes needed:

```
TURSO_DATABASE_URL=file:./local.db
TURSO_AUTH_TOKEN=
```

This tells the app to use a SQLite file at `local.db` in your project root. No Turso account required for local development.

For **production on Vercel**, you will need real Turso credentials (see Step 7).

### Step 5 — Create the database tables

Run this command to create all three tables in your local SQLite file:

```bash
npx drizzle-kit push
```

You should see output like:

```
[✓] Changes applied:
  - Created table `events`
  - Created table `participants`
  - Created table `availability`
```

A file called `local.db` will appear in your project root. This is your local database. You can inspect it with any SQLite viewer (e.g. [TablePlus](https://tableplus.com), [DB Browser for SQLite](https://sqlitebrowser.org)).

### Step 6 — Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Create an event — it is now saved to your local database. Open the event URL in a second browser tab and join as a different participant to test multi-user availability.

### Step 7 — Set up Turso for production (Vercel deploy)

When you are ready to deploy:

**Create a Turso database:**

```bash
# Install the Turso CLI
brew install tursodatabase/tap/turso   # macOS
# or: curl -sSfL https://get.tur.so/install.sh | bash

# Log in
turso auth login

# Create your database
turso db create when

# Get your credentials
turso db show when          # copy the URL
turso db tokens create when # copy the token
```

**Add to Vercel:**

Go to your Vercel project → Settings → Environment Variables and add:

```
TURSO_DATABASE_URL   =  libsql://your-db-name.turso.io
TURSO_AUTH_TOKEN     =  your-token-here
```

**Run the migration against your production database:**

```bash
TURSO_DATABASE_URL=libsql://your-db-name.turso.io \
TURSO_AUTH_TOKEN=your-token-here \
npx drizzle-kit push
```

Then deploy normally:

```bash
git push   # triggers Vercel deploy
```

---

## Project Structure — Every New File Explained

```
src/
├── db/
│   ├── schema.ts          ← Table definitions
│   ├── client.ts          ← Database connection
│   └── queries.ts         ← All SQL query functions
├── lib/
│   └── validate.ts        ← Request validation helpers
└── app/
    └── api/
        └── events/
            ├── route.ts                   ← POST /api/events
            └── [id]/
                ├── route.ts               ← GET /api/events/[id]
                ├── join/route.ts          ← POST /api/events/[id]/join
                └── availability/route.ts  ← PUT /api/events/[id]/availability

drizzle.config.ts    ← Drizzle Kit config (project root)
.env.local.example   ← Environment variable template
```

---

## How Each File Works

### `src/db/schema.ts`
Defines the three database tables using Drizzle's schema syntax. This file is the single source of truth for the database shape — TypeScript types for all queries are inferred directly from it, so there is no manual type duplication.

**`events` table** — one row per scheduling event. Stores the event name, date range, and visible time window. All slot math is derivable from these fields. No slot counts, no time arrays, no denormalized data.

**`participants` table** — one row per person who joins an event. Has two indexes: one on `event_id` for fast participant lookups, and one on `edit_token` for fast token authorization on every availability write.

**`availability` table** — the sparsest table. One row per available slot per participant — that's it. There is no `available` column. The presence of a row means available; absence means unavailable. The composite primary key `(participant_id, slot_index)` enforces uniqueness at the database level. There is no `created_at` column — it would add noise with zero query value.

---

### `src/db/client.ts`
Creates the Turso database connection and the Drizzle instance. Reads `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` from environment variables. Exported as `db` — used directly in `queries.ts` and route handlers with no wrapper.

For local development, `TURSO_DATABASE_URL=file:./local.db` makes it use a plain SQLite file. The connection behaves identically to a real Turso database.

---

### `src/db/queries.ts`
Every SQL query in the app lives here as a named function. Route handlers call these functions directly — no raw SQL anywhere else in the codebase.

Key functions:

**`createEvent(data)`** — inserts one row into the events table.

**`getEventById(id)`** — selects a single event by ID.

**`createParticipant(data)`** — inserts one row into the participants table.

**`getParticipantByToken(token)`** — looks up a participant by their edit token. Used to authorize availability writes. This is the entire auth system.

**`bulkReplaceAvailability(participantId, slotIndexes)`** — the most important write operation. Runs DELETE then INSERT inside a single transaction. Atomically replaces all of a participant's availability with the new set. An empty array clears all their slots. This is always a full replacement — never a partial update.

**`getOverlapMap(eventId)`** — the heatmap query. Runs:
```sql
SELECT slot_index, COUNT(*) as overlap_count
FROM availability
JOIN participants ON participants.id = availability.participant_id
WHERE participants.event_id = ?
GROUP BY slot_index
```
Returns only slots with at least one available participant. The frontend treats missing slots as zero.

**`getEventWithOverlap(eventId)`** — the consolidated read used by the polling endpoint. Runs `getEventById`, `getParticipantsByEventId`, and `getOverlapMap` in parallel with `Promise.all`. Returns the event, a sanitized participant list (edit tokens stripped), and the overlap map — everything needed to render the heatmap in one call.

---

### `src/lib/validate.ts`
Lightweight validation functions — plain TypeScript, no external schema library. Every route handler validates its request body before touching the database.

**`validateEventPayload(body)`** — validates event creation: name length, date format, date range (max 14 days), hour range, end after start.

**`validateJoinPayload(body)`** — validates display name: present and under 50 characters.

**`validateAvailabilityPayload(body, totalSlots)`** — validates the slot index array: must be integers, every value must be within `0` to `totalSlots - 1`. Bounds checking prevents a client from writing slot indexes that don't exist on the event. Deduplicates defensively.

**`extractEditToken(headers)`** — reads the `x-edit-token` header from the request. Returns `null` if missing or empty.

---

### `src/app/api/events/route.ts` — `POST /api/events`
Creates a new event. Validates the payload, generates a `nanoid(10)` ID, inserts the row, and returns the created event. The frontend navigates to `/event/[id]` using the returned ID.

**Request:**
```json
{
  "name": "Team sync",
  "startDate": "2025-06-16",
  "endDate": "2025-06-20",
  "startHour": 9,
  "endHour": 17
}
```

**Response `201`:**
```json
{
  "id": "abc1234567",
  "name": "Team sync",
  "startDate": "2025-06-16",
  ...
}
```

---

### `src/app/api/events/[id]/route.ts` — `GET /api/events/[id]`
The polling endpoint. Called every 4 seconds by every participant viewing the event. Returns the event metadata, participant list (names only — no tokens), and the full overlap map in one response.

**Response `200`:**
```json
{
  "event": { "id": "abc1234567", "name": "Team sync", ... },
  "participants": [
    { "id": "xyz", "displayName": "Alice", ... }
  ],
  "overlapMap": { "4": 3, "5": 3, "6": 2, "36": 1 }
}
```

The `overlapMap` keys are slot indexes. Values are participant counts. The frontend uses this to color heatmap cells. Missing keys mean zero overlap.

---

### `src/app/api/events/[id]/join/route.ts` — `POST /api/events/[id]/join`
Registers a participant. Verifies the event exists, validates the display name, generates a `nanoid(21)` edit token, inserts the participant row, and returns the token.

**This is the only time the edit token is sent to the client.** The client stores it in `localStorage`. It is never returned again — if lost, the participant must rejoin with a new name.

**Request:**
```json
{ "displayName": "Alice" }
```

**Response `201`:**
```json
{
  "participantId": "xyz1234567",
  "displayName": "Alice",
  "editToken": "V1StGXR8_Z5jdHi6B-myT"
}
```

---

### `src/app/api/events/[id]/availability/route.ts` — `PUT /api/events/[id]/availability`
The availability write endpoint. Token-gated and transactional.

**Authorization flow:**
1. Read `x-edit-token` from request header
2. Look up participant by token — if not found, return `401`
3. Verify `participant.eventId === params.id` — if mismatch, return `403`
4. Validate slot indexes against event bounds
5. Run full replacement transaction

**Request:**
```json
{ "slots": [0, 1, 2, 4, 5, 36, 37, 38] }
```

**Response `200`:**
```json
{ "ok": true }
```

Sending an empty array clears all of a participant's availability. This is idempotent — sending the same slots twice produces the same result.

---

### `drizzle.config.ts`
Configuration for the Drizzle Kit CLI. Points to `src/db/schema.ts` as the schema source and `local.db` as the local database. Used by `npx drizzle-kit push` to create or update tables.

---

## How Data Flows Through the App

```
User fills EventForm
        ↓
POST /api/events → insert into events table
        ↓
Navigate to /event/[id]
        ↓
GET /api/events/[id] → load event + participants + overlapMap
        ↓
User enters name → POST /api/events/[id]/join
        ↓
Server creates participant, returns editToken
        ↓
editToken stored in localStorage
        ↓
Grid becomes interactive
        ↓
User drags → drag completes → one setState
        ↓
PUT /api/events/[id]/availability
  header: x-edit-token
  body: { slots: [0,1,2,4,5...] }
        ↓
Server: verify token → DELETE old rows → INSERT new rows (transaction)
        ↓
Every 4 seconds: GET /api/events/[id] polls
        ↓
overlapMap updates → HeatmapGrid rerenders
```

---

## The Edit Token — The Entire Auth System

There is no login, no session, no JWT. The system works like this:

1. You join an event → server generates a random 21-character token
2. Token is returned to your browser once and stored in `localStorage`
3. Every time you save availability, your browser sends the token in the `x-edit-token` header
4. The server looks up the token, finds your participant row, verifies you belong to this event, and allows the write

That is it. The token is a secret shared between you and the server. Lose it (clear localStorage), and you re-join with a new name to get a new token. No existing availability is lost — the old participant row stays in the database.

---

## The Availability Write — Why Full Replacement

When you save your slots, the server does not diff your old slots against the new ones. It deletes all your existing rows and inserts the new set in a single transaction. This design choice:

- **Eliminates merge conflicts** — two writes can never produce inconsistent state
- **Makes the operation idempotent** — saving the same slots twice gives the same result
- **Keeps the code simple** — no diff logic, no conflict resolution, no patch system
- **Keeps the database clean** — no orphaned rows, no stale data

The only tradeoff is that a very large slot set (hundreds of slots) sends more rows than a diff would. For a 14-day, 8-hour event at 15-minute intervals, the maximum slot count is 448. That is a small insert by any database's standards.

---

## Common Issues

**`TURSO_DATABASE_URL environment variable is not set`**
You forgot to create `.env.local`. Run `cp .env.local.example .env.local` and restart the dev server.

**Tables don't exist / `no such table: events`**
You haven't run the migration yet. Run `npx drizzle-kit push`.

**`401 Invalid edit token` when saving availability**
Your `localStorage` token is stale or missing. Click "Change name" in the header to rejoin and get a fresh token.

**Heatmap doesn't update for other participants**
The polling interval is 4 seconds. Wait a moment and it will refresh. If it never updates, check the browser console for errors on the `GET /api/events/[id]` request.

**`403 Token does not belong to this event`**
You are sending the edit token from one event to a different event's availability endpoint. This should not happen in normal use — it means `localStorage` has a token stored under the wrong key.

**`drizzle-kit push` shows no changes**
The tables already exist and match the schema. This is fine — run it again anytime you change `schema.ts` to apply updates.
