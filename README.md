# Where's Waldo — A Photo Tagging App

The Odin Project (NodeJS course) submission.

**Stack:** Express + PostgreSQL (Prisma) backend, React (Vite) frontend.

## Structure

```
wheres-waldo/
├── server/     # Express API + Prisma/PostgreSQL
└── client/     # React frontend (Vite)
```

## 1. Setup PostgreSQL

Create a local database (or use a free hosted one e.g. Neon, Supabase, Railway):

```
createdb wheres_waldo
```

## 2. Backend setup

```bash
cd server
npm install
cp .env.example .env
# edit .env and set DATABASE_URL to your postgres connection string

npx prisma migrate dev --name init
npm run seed        # loads example puzzle data
npm run dev          # starts on http://localhost:3000
```

**Add real images:** drop your puzzle .jpg files into `server/public/images/`
(e.g. `beach.jpg`, `city.jpg`) and update `prisma/seed.js` with the
`xPercent` / `yPercent` coordinates of where each character is hiding.
Coordinates are % of image width/height so they work for any image size.

Tip for finding coordinates: open the image in an editor/browser, hover
over the character, and note `(pixel_x / image_width) * 100` and
`(pixel_y / image_height) * 100`.

## 3. Frontend setup

```bash
cd client
npm install
cp .env.example .env   # VITE_API_URL should point at your server
npm run dev             # starts on http://localhost:5173
```

Open http://localhost:5173 — pick a puzzle, click on the image, choose
who you were pointing at, and race the clock to find everyone.

## How it works

- **Coordinates hidden until found**: `GET /api/images/:id` only returns
  character names, never positions. Clicks are checked server-side in
  `POST /api/sessions/:sessionId/check`, which does the distance/tolerance
  math and only reveals a character's real `xPercent`/`yPercent` once it's
  actually been found.
- **Server-side timing, anonymous sessions**: the moment a puzzle loads, the
  client calls `POST /api/images/:id/start`, which creates a `GameSession`
  row stamped with `startedAt` and hands back a `sessionId`. That id is how
  the server keeps track of an otherwise-anonymous player for the rest of
  the round. When the last character is found, the server stamps
  `finishedAt` itself and computes `elapsedMs = finishedAt - startedAt` —
  the client never gets to report its own time, so it can't be hacked via
  devtools. The on-screen timer is just a cosmetic display driven off the
  server's `startedAt`.
- **Screen-size-proof coordinates**: clicks are converted to a percentage
  of the image's rendered width/height (`xPercent`/`yPercent`), not raw
  pixels, so the same click lands correctly whether the puzzle is shown on
  a phone or an ultrawide monitor.
- **Targeting box**: clicking the photo drops a dashed square at that spot
  with a dropdown of remaining characters (`TargetingBox.jsx`); clicking
  anywhere outside it closes it without guessing.

## API

| Method | Route                              | Description                                       |
|--------|--------------------------------------|----------------------------------------------------|
| GET    | `/api/images`                       | list puzzles (id, title, thumbnail)                |
| GET    | `/api/images/:id`                    | puzzle details + character names                  |
| POST   | `/api/images/:id/start`              | start a timed session, returns `{sessionId, startedAt}` |
| GET    | `/api/images/:id/leaderboard`        | top 10 times for this puzzle                       |
| GET    | `/api/sessions/:sessionId`           | resync elapsed time / found progress               |
| POST   | `/api/sessions/:sessionId/check`     | check a click `{characterId, xPercent, yPercent}`  |
| POST   | `/api/sessions/:sessionId/leaderboard` | submit score `{name}` — time is read from the session, not the request |

## Deploying

- Server: Render / Railway / Fly.io (attach a managed Postgres)
- Client: Vercel / Netlify (set `VITE_API_URL` to your deployed server URL, and update the server's `CLIENT_ORIGIN` env var to match)

## Assignment checklist (per TOP brief)

- [x] Photo + character positions saved in the database (pixel-equivalent, stored as %)
- [x] Click opens a targeting box with a character dropdown
- [x] Selecting a character validates against the backend
- [x] Correct → marker placed at the real location; wrong → error flash; box closes either way
- [x] Coordinates normalized (% based) across screen sizes
- [x] Time tracked server-side (`GameSession.startedAt` → `finishedAt`), not client-side
- [x] Anonymous users tracked via `sessionId` for the duration of a round
- [x] Name-entry popup + leaderboard once all characters are found
- [x] Extra credit: multiple images to choose from before starting

## Nice-to-haves (stretch, per TOP project brief)

- [ ] Circle animation around found characters
- [ ] Multiple difficulty levels / more puzzle images
- [ ] Profanity filter on leaderboard names
- [ ] Mobile-friendly tap targets
