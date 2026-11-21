/**
 * Seeds the local database with fake viewers so the town can be built
 * without Twitch access. Safe to re-run: does nothing if citizens exist.
 * Pass --reset to wipe and reseed.
 */
import { sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { citizens, homes } from "../src/db/schema";

const COUNT = 48;
const COLUMNS = 8;

// Small deterministic PRNG so every seed produces the same town.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ADJECTIVES = ["Sleepy", "Turbo", "Cosmic", "Fuzzy", "Pixel", "Salty", "Mellow", "Crispy", "Lucky", "Noodle", "Doodle", "Spicy"];
const NOUNS = ["Otter", "Goblin", "Waffle", "Badger", "Comet", "Pancake", "Gecko", "Wizard", "Pickle", "Moth", "Toast", "Llama"];
const WALLS = ["#f4e1c1", "#e8d5f2", "#cfe8f7", "#f7d6cf", "#e2f2d0", "#fff1b8", "#d9d9d9"];
const ROOFS = ["#b5523b", "#4a6fa5", "#5b8c51", "#7a4b8c", "#c48a2c", "#444444"];

async function main() {
  const reset = process.argv.includes("--reset");
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(citizens);

  if (count > 0 && !reset) {
    console.log(`Database already has ${count} citizens; skipping seed (use --reset to reseed).`);
    return;
  }
  if (reset) await db.delete(citizens); // homes cascade

  const rand = mulberry32(2026);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const used = new Set<string>();

  for (let i = 0; i < COUNT; i++) {
    let displayName: string;
    do displayName = `${pick(ADJECTIVES)}${pick(NOUNS)}${Math.floor(rand() * 100)}`;
    while (used.has(displayName));
    used.add(displayName);

    // Skewed distribution: many short subs and non-subs, a few long-timers.
    const roll = rand();
    const subMonths = roll < 0.3 ? 0 : Math.floor(Math.pow(rand(), 2) * 40) + 1;
    const subTier = subMonths === 0 ? 0 : rand() < 0.8 ? 1 : rand() < 0.7 ? 2 : 3;
    const followedAt = new Date(Date.now() - (subMonths * 30 + Math.floor(rand() * 200)) * 86_400_000);

    const [citizen] = await db
      .insert(citizens)
      .values({
        twitchId: `seed-${i + 1}`,
        login: displayName.toLowerCase(),
        displayName,
        subMonths,
        subTier,
        followedAt,
      })
      .returning();

    await db.insert(homes).values({
      citizenId: citizen.id,
      plotX: i % COLUMNS,
      plotY: Math.floor(i / COLUMNS),
      name: `${displayName}'s place`,
      wallColor: pick(WALLS),
      roofColor: pick(ROOFS),
      decoration: "none",
    });
  }
  console.log(`Seeded ${COUNT} citizens and homes.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
