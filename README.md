# Doodletown

A town built from a streamer's community. Every viewer is a **citizen** with a
**home**. The longer they've been subscribed, the bigger the home and the more
they can customize. Click any home to see who lives there.

## Stack

- **Next.js** (App Router, TypeScript) for the page and API routes
- **PostgreSQL** with **Drizzle ORM** for data
- **PixiJS** to draw the interactive town

## Getting started

You need Node 22+ and a local PostgreSQL.

```bash
npm install
npm run db:setup   # apply migrations + seed 48 sample viewers
npm run dev        # http://localhost:3000
```

The app uses `DATABASE_URL`, defaulting to
`postgresql://town:town@localhost:5432/town_dev` (see `.env.example`).

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run db:generate` | Create a migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Add sample viewers (skips if any exist) |
| `npm run db:reset` | Wipe citizens and reseed |

## Home tiers

Defined in `src/lib/homes.ts`. Months are cumulative subscribed months.

| Tier | Months | Unlocks |
| --- | --- | --- |
| Tent | 0 | Wall color |
| Cottage | 1+ | Roof color, flowers |
| House | 3+ | Lamp |
| Townhouse | 6+ | Second story, flag |
| Manor | 12+ | Chimney, garden |
| Castle | 24+ | Towers, fountain |

## Layout

```
src/
  app/api/town/route.ts        GET all citizens + homes
  app/api/homes/[id]/route.ts  PATCH a home (tier rules enforced)
  components/TownCanvas.tsx    PixiJS rendering + click handling
  components/HomePanel.tsx     Citizen details + customize form
  db/schema.ts                 citizens, homes tables
  lib/homes.ts                 tiers and edit validation
scripts/seed.ts                sample data
drizzle/                       SQL migrations
```

## Roadmap

- [ ] "Log in with Twitch" (OAuth) so only owners can edit their home.
      Until then, editing is enabled in development only.
- [ ] Sync citizens from the Twitch API (subscribers, followers, avatars)
- [ ] Pan and zoom around large towns
