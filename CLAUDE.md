@AGENTS.md

# Doodletown notes

- Postgres is not started automatically in cloud sessions. Run `service postgresql start`
  before anything that touches the database, then `npm run db:setup` if tables are missing.
- `DATABASE_URL` defaults to `postgresql://town:town@localhost:5432/town_dev`.
- After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.
- Tier rules live in `src/lib/homes.ts` and are enforced server-side in the PATCH route. Keep UI and API using it.
- No Google Fonts or other build-time downloads: the cloud environment's network only allows
  package registries and Twitch hosts (api.twitch.tv, id.twitch.tv, static-cdn.jtvnw.net).
- Twitch data isn't wired up yet; development uses seeded sample viewers (`scripts/seed.ts`).
