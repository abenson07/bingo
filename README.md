# Bingo (Host + Participants)

A two-sided bingo web app where:

- the **host/caller** marks called numbers
- **participants** join from a public URL and see called updates live (polling every 1.5s)

## Stack

- Next.js (App Router) + TypeScript
- Prisma + SQLite
- Zod validation
- Vitest unit tests

## Run locally

1. Install dependencies

   ```bash
   npm install
   ```

2. Setup database

   ```bash
   cp .env.example .env
   npm run prisma:migrate -- --name init
   ```

3. Start app

   ```bash
   npm run dev
   ```

4. Open:

   - Home: `http://localhost:3000`
   - Create a session from the home page, then use generated links:
     - Host link: `http://localhost:3000/host/<SLUG>?token=<HOST_TOKEN>`
     - Participant link: `http://localhost:3000/join/<SLUG>`

## Commands

- Lint: `npm run lint`
- Test: `npm test`
- Build: `npm run build`

## API overview

- `POST /api/sessions` — create session
- `GET /api/sessions/:slug/state` — session snapshot (players + called numbers)
- `POST /api/sessions/:slug/join` — participant joins session
- `GET /api/sessions/:slug/calls` — called numbers list
- `POST /api/sessions/:slug/calls` — host marks called number
