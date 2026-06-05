# When
### A lightweight group scheduling app — no account required

A faithful clone of [When2meet](https://www.when2meet.com) built with Next.js and SQLite. Create a scheduling event, share the link, and let participants mark their availability on a time grid. A heatmap shows where everyone overlaps. No AI, no auto-scheduling — just a clean visual tool for humans to coordinate.

---

## Stack

- **Frontend** — Next.js 14, React, TypeScript, Tailwind CSS
- **Backend** — Next.js Route Handlers
- **Database** — Turso (SQLite) + Drizzle ORM

---

## Local Setup

### 1. Scaffold the project

```bash
npx create-next-app@14 when
```

Answer the prompts:

```
ESLint?                        → Yes
Tailwind CSS?                  → Yes
src/ directory?                → Yes
App Router?                    → Yes
Turbopack?                     → No
Customize import alias?        → No
```

### 2. Move into the project and clear placeholders

```bash
cd when
rm -rf src/
```

### 3. Copy in the source files

Drop the `src/` folder and `drizzle.config.ts` from this repo into your project root.

### 4. Install dependencies

```bash
npm install nanoid @libsql/client drizzle-orm
npm install --save-dev drizzle-kit
```

### 5. Configure environment

```bash
cp .env.local.example .env.local
```

The default values work for local development — no changes needed:

```
TURSO_DATABASE_URL=file:./local.db
TURSO_AUTH_TOKEN=
```

### 6. Create the database tables

```bash
npx drizzle-kit push
```

### 7. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Deploying to Vercel

1. Create a Turso database and grab your URL and auth token from [turso.tech](https://turso.tech)
2. Add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to your Vercel environment variables
3. Run `npx drizzle-kit push` against your production database
4. Push to GitHub — Vercel deploys automatically
