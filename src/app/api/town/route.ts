import { connection } from "next/server";
import { db } from "@/db";
import { tierFor } from "@/lib/homes";

/** All citizens with their homes, for drawing the town. */
export async function GET() {
  await connection(); // always read fresh data, never prerender
  const rows = await db.query.citizens.findMany({
    with: { home: true },
    orderBy: (c, { asc }) => [asc(c.id)],
  });

  const citizens = rows
    .filter((c) => c.home)
    .map((c) => ({
      id: c.id,
      login: c.login,
      displayName: c.displayName,
      avatarUrl: c.avatarUrl,
      subMonths: c.subMonths,
      subTier: c.subTier,
      followedAt: c.followedAt,
      tier: tierFor(c.subMonths).key,
      home: c.home!,
    }));

  return Response.json({ citizens });
}
