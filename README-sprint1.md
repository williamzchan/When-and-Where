# When — A Lightweight When2meet Clone
### Sprint 1: Frontend

---

## What is this?

Yes — this is the complete frontend of the app. It is a faithful recreation of [When2meet](https://www.when2meet.com), built with Next.js. It runs entirely in the browser with no backend yet. In Sprint 2, the mock data gets replaced with a real database (Turso + Drizzle ORM) and API routes.

By the end of Sprint 1, a user can:

- Create a scheduling event with a name, date range, and time window
- Get a shareable link to that event
- Enter a display name (no account required)
- Click and drag on a time grid to mark their availability
- See a live heatmap showing where everyone overlaps
- Hover any slot on the heatmap to see exactly who is free at that time

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Framework | Next.js 14 (App Router) | File-based routing, zero config, deploys free on Vercel |
| UI | React 18 + TypeScript | Component model, type safety |
| Styling | Tailwind CSS v3 | Utility classes, no stylesheet to maintain |
| ID generation | nanoid | Short, URL-safe unique IDs for events |
| Persistence (Sprint 1) | sessionStorage + localStorage | No backend yet — browser storage fills in |
| Database (Sprint 2) | Turso (SQLite) + Drizzle ORM | Planned — not yet wired up |

---

## Prerequisites

Make sure you have these installed before starting:

- **Node.js** v18 or higher — [nodejs.org](https://nodejs.org)
- **npm** v9 or higher (comes with Node)
- A code editor (VS Code recommended)

Check your versions:

```bash
node --version   # should print v18.x.x or higher
npm --version    # should print 9.x.x or higher
```

---

## Step-by-Step Setup

### Step 1 — Scaffold a new Next.js project

Run this command in your terminal. It creates a fresh Next.js 14 project with TypeScript, Tailwind, and the App Router already configured:

```bash
npx create-next-app@14 when
```

`create-next-app` will ask you a series of questions. Answer them exactly like this:

```
Would you like to use ESLint?                          → Yes
Would you like to use Tailwind CSS?                    → Yes
Would you like your code inside a src/ directory?      → Yes
Would you like to use App Router?                      → Yes
Would you like to use Turbopack for next dev?          → No
Would you like to customize the import alias (@/*)?    → No
```

This takes about 60 seconds. When it finishes, move into the project folder:

```bash
cd when
```

### Step 2 — Delete the generated placeholder files

`create-next-app` puts its own placeholder `page.tsx`, `globals.css`, and other files into `src/`. You must delete them before copying ours in — if you skip this, the files will conflict and cause errors.

```bash
rm -rf src/
```

### Step 3 — Copy the sprint source files

Copy the `src/` folder from this sprint into your project root. You can do this in the terminal or by dragging the folder in Finder / File Explorer.

**Terminal:**
```bash
cp -r /path/to/sprint1/src ./src
```

**Finder / File Explorer:**
Drag the `src/` folder from the sprint files into your `when/` project folder.

After copying, your project should look like this:

```
when/
├── src/                    ← sprint files now live here
│   ├── app/
│   ├── components/
│   ├── lib/
│   └── types/
├── package.json
├── next.config.mjs
├── tailwind.config.mjs
├── postcss.config.mjs
└── tsconfig.json
```

### Step 4 — Verify the Tailwind config

Open `tailwind.config.ts` (or `tailwind.config.mjs`) and confirm the `content` array looks like this:

```js
/** @type {import('tailwindcss').Config} */
const config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
export default config;
```

If `create-next-app` generated different paths in `content`, replace them with the line above. This tells Tailwind which files to scan for class names — if it's wrong, your styles won't apply.

### Step 5 — Install the one extra dependency

The only package not included by default is `nanoid`, which generates short unique IDs for events:

```bash
npm install nanoid
```

### Step 6 — Start the dev server

```bash
npm run dev
```

Open your browser to [http://localhost:3000](http://localhost:3000).

You should see the event creation form. If you see a blank page or an error, check the terminal — it will tell you exactly what went wrong.

### Step 7 — Try it out

1. Fill in an event name, date range, and time window
2. Click **Create event** — you'll be redirected to `/event/abc123`
3. Enter any display name
4. Click and drag on the left grid to mark your availability (green = available)
5. Watch the heatmap on the right update in real time
6. Hover any blue cell on the heatmap to see who's free

---

## Project Structure — Every File Explained

```
src/
├── app/                          ← Next.js pages (App Router)
│   ├── layout.tsx                ← Root HTML shell
│   ├── globals.css               ← Tailwind base styles
│   ├── page.tsx                  ← Home page (event creation)
│   └── event/
│       └── [id]/
│           └── page.tsx          ← Event page (grid + heatmap)
│
├── components/
│   ├── event-form/
│   │   └── EventForm.tsx         ← The creation form
│   ├── grid/
│   │   ├── AvailabilityGrid.tsx  ← Your personal grid (drag to paint)
│   │   ├── HeatmapGrid.tsx       ← Group overlap visualization
│   │   ├── GridCell.tsx          ← Individual grid cells
│   │   └── TimeLabels.tsx        ← Left-side time column
│   └── ui/
│       ├── NameEntry.tsx         ← Display name input gate
│       └── ShareLink.tsx         ← Copy-link widget
│
├── lib/
│   ├── slots.ts                  ← All time/slot math
│   ├── heatmap.ts                ← Overlap aggregation logic
│   ├── mock-data.ts              ← Fake participants for Sprint 1
│   └── slots.test.ts             ← Tests for slot math (42 passing)
│
└── types/
    ├── index.ts                  ← All shared TypeScript types
    └── global.d.ts               ← CSS import declaration
```

---

## How Each File Works

### `src/app/layout.tsx`
The root HTML wrapper for every page. Sets the page title, applies the base font, and renders the gray background. Next.js requires this file — every page is wrapped inside it automatically.

---

### `src/app/globals.css`
Three lines of Tailwind setup (`@tailwind base/components/utilities`) plus two small custom classes:
- `.no-select` — prevents text from being highlighted during a click-drag on the grid
- `.grid-cell` — adds a subtle 80ms color transition so cells feel smooth when you paint over them

---

### `src/app/page.tsx`
The home page at `/`. It simply renders the `EventForm` component centered on the screen, with the app wordmark above it. No logic lives here — it's intentionally thin.

---

### `src/app/event/[id]/page.tsx`
The most important file in the app. This is the event page at `/event/abc123`. It is the central orchestrator that:

1. **Loads the event** — reads from `sessionStorage` (set when the event was created). If not found, falls back to mock data so the demo always works
2. **Restores state** — checks `localStorage` for a previously entered name and saved slot selections, so refreshing the page doesn't lose your work
3. **Shows the name gate** — if no name is set, renders `NameEntry` instead of the grids
4. **Builds the participant list** — merges the 5 mock participants with your own live slot selections, so your availability appears in the heatmap immediately as you paint
5. **Renders the two-column layout** — `AvailabilityGrid` on the left, `HeatmapGrid` on the right
6. **Handles mobile** — renders a tab toggle (My availability / Group view) on small screens instead of the side-by-side layout

---

### `src/components/event-form/EventForm.tsx`
The creation form at `/`. Collects:
- **Event name** — free text, max 100 characters
- **Date range** — two date pickers (start and end), max 14 days apart
- **Time window** — two dropdowns (e.g. 9:00 AM to 5:00 PM)

It validates the inputs, shows inline errors, and displays a live preview ("5 days × 8 hours = 160 time slots") before you submit.

On submit, it creates an `Event` object with a `nanoid` ID, stores it in `sessionStorage`, then navigates to `/event/[id]`.

> **Sprint 2 change:** The `sessionStorage.setItem` call gets replaced with `fetch('POST /api/events')`.

---

### `src/components/grid/AvailabilityGrid.tsx`
The personal availability grid — the green paintable grid on the left. This is the most technically complex component.

**Layout:** Renders day columns × time-slot rows. Each cell gets a `data-slot` attribute containing its slot index number.

**Drag interaction — how it works:**
All pointer events are attached to the grid container, not to individual cells. This is called "event delegation" and is critical for performance.

1. `onPointerDown` — user touches a cell. The mode is set: if the cell was already green (selected), mode = **erase**. If it was empty, mode = **paint**. `setPointerCapture` is called so events keep firing even if the cursor leaves the browser window mid-drag.
2. `onPointerMove` — as the cursor moves, we use `document.elementFromPoint()` to find which cell is under it, read its `data-slot` number, and directly toggle its CSS class (green or white). **No React state is touched during the drag.**
3. `onPointerUp` — drag ends. We call `setMySlots()` exactly once. React rerenders exactly once. The grid commits the visual state that was already showing.

This means dragging across 80 cells costs exactly the same as clicking one cell in React's eyes.

---

### `src/components/grid/HeatmapGrid.tsx`
The group overlap grid on the right. Read-only — no dragging.

Each cell's color is determined by how many participants are available at that slot, expressed as a fraction of the total (e.g. 3 out of 5 = 60% intensity = medium blue).

When you hover a cell, a tooltip panel appears on the right showing:
- The time of that slot (e.g. "10:00 AM")
- How many people are free ("3 of 5 available")
- Each person's name with a blue dot

The overlap data is computed once via `useMemo` and never recomputed unless the participants list changes.

---

### `src/components/grid/GridCell.tsx`
Two memoized cell components:

**`AvailabilityCell`** — used in the personal grid. Green when selected, white when not. Wrapped in `React.memo` so it only rerenders when its own `isSelected` prop changes. With 160+ cells in a typical event, this is the difference between smooth and janky.

**`HeatmapCell`** — used in the group heatmap. Color derived from intensity. Calls `onHover` on mouse enter/leave to trigger the tooltip.

---

### `src/components/grid/TimeLabels.tsx`
The column of time labels on the left edge of both grids (9:00 AM, 10:00 AM, etc.). Only renders labels on the hour — in-between slots get an empty row to keep the grid compact. Completely static once the event is loaded.

---

### `src/components/ui/NameEntry.tsx`
A simple form that gates access to the grid. You must enter a name before the grid becomes interactive. The name is stored in `localStorage` so you don't have to re-enter it if you refresh.

No password, no email, no account — just a display name. This is the same model When2meet uses.

> **Sprint 2 change:** On submit, this will call `POST /api/events/[id]/join`, which returns an `edit_token` stored in localStorage. That token authorizes future availability writes.

---

### `src/components/ui/ShareLink.tsx`
Displays the event URL and a copy button. Uses the `navigator.clipboard` API with a fallback for older browsers. The button briefly shows "✓ Copied" for 2 seconds after clicking.

In Sprint 1 this URL is already real — it points to `/event/[id]` on whatever host the app is running on (localhost:3000 in development, your Vercel URL in production).

---

### `src/lib/slots.ts`
The mathematical foundation of the entire app. **All time arithmetic lives here and nowhere else.**

The core idea: instead of storing timestamps like `"2025-06-16T09:30:00"`, we store integers called **slot indexes**. Slot 0 is the first time slot of the event. Slot 1 is 15 minutes later. Slot 32 is the first slot of the second day (for an 8-hour event).

Key functions:
- `slotsPerDay(event)` — e.g. 9am–5pm = 32 slots
- `totalSlots(event)` — total cells in the grid (e.g. 5 days × 32 = 160)
- `slotToPosition(event, index)` — converts `42` → `{ dayIndex: 1, slotInDay: 10 }` (grid coordinates)
- `positionToSlot(event, day, slot)` — converts grid coordinates back to an index
- `slotToTimeLabel(event, index)` — converts `42` → `"10:30 AM"` for display
- `timeRowLabels(event)` — generates the left-side time label column
- `allDayLabels(event)` — generates column headers like "Mon 6/16"

This file has 42 unit tests (`slots.test.ts`) that verify every function including boundary cases and round-trips.

---

### `src/lib/heatmap.ts`
Aggregates participant availability into the overlap map used by the heatmap.

`buildOverlapMap(participants)` walks every participant's slot set and builds a `Map<slotIndex, string[]>` — for each slot, which participants are free. This is the only computation that drives the entire heatmap visualization.

Also contains:
- `heatmapIntensity()` — converts a count to a 0–1 float
- `intensityToColorClass()` — maps that float to a Tailwind CSS class (5-step blue scale)

---

### `src/lib/mock-data.ts`
Five fake participants (Alice, Ben, Carol, Dan, Eve) with realistic, overlapping availability across a Mon–Fri week. Wednesday is deliberately the most popular day — the heatmap will show a clear dark cluster there, making the visualization immediately convincing.

These mock participants are merged with your own live selections in the event page, so the heatmap always has interesting data to display even before any real users join.

> **Sprint 2 change:** `getMockParticipants()` gets replaced with a fetch call that reads real availability rows from the database.

---

### `src/types/index.ts`
Shared TypeScript types used across the whole app. The most important ones:

- `Event` — mirrors the future `events` database table exactly
- `Participant` — has a `slots: Set<number>` field (sparse — only available slots, never unavailable ones)
- `OverlapMap` — `Map<slotIndex, string[]>` — the derived heatmap structure
- `DragState` — typed to communicate that it lives in a `useRef`, not `useState`

---

## How Data Flows Through the App

```
User fills EventForm
        ↓
Event object created with nanoid ID
        ↓
Stored in sessionStorage → navigate to /event/[id]
        ↓
Event page loads event from sessionStorage
        ↓
User enters name → stored in localStorage
        ↓
AvailabilityGrid renders (interactive)
        ↓
User drags → DOM updates directly (no React rerender)
        ↓
User lifts finger/mouse → one setState → mySlots updated
        ↓
mySlots saved to localStorage
        ↓
Participant list rebuilt (useMemo) → includes "me" with mySlots
        ↓
buildOverlapMap() runs → new OverlapMap derived
        ↓
HeatmapGrid rerenders with updated colors
```

---

## Sprint 1 vs Sprint 2 — What Changes

Sprint 1 uses browser storage as a stand-in for the backend. Every Sprint 2 swap point is clearly marked in the code with a comment. Here's the full list:

| Sprint 1 (now) | Sprint 2 (next) |
|---|---|
| Event stored in `sessionStorage` | `POST /api/events` → Turso DB |
| Participants from `mock-data.ts` | `GET /api/events/[id]` → real rows |
| Slots saved to `localStorage` | `POST /api/events/[id]/availability` |
| Name stored in `localStorage` | `POST /api/events/[id]/join` returns `edit_token` |
| No real-time updates | `setInterval` polls `GET /api/events/[id]` every 4 seconds |

The component tree, slot indexing system, types, and all UI logic stay exactly the same.

---

## Common Issues

**"Module not found: nanoid"**
Run `npm install nanoid` and restart the dev server.

**Tailwind classes not applying**
Check that `tailwind.config.mjs` has `content: ['./src/**/*.{ts,tsx}']`. Restart the dev server after changing it.

**The event page shows mock data even after creating an event**
This is expected if you navigated directly to `/event/[id]` without going through the creation form first. `sessionStorage` is per-tab, so opening a link in a new tab will fall back to mock data. Sprint 2 fixes this by reading from the database instead.

**Drag doesn't work on mobile**
It should — the grid uses Pointer Events which handle both mouse and touch. If you're seeing issues, make sure `touch-none` is applied to the grid container (it is by default) to prevent the browser's native scroll from interfering with the drag gesture.
