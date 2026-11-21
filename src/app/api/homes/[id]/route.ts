import type { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { homes } from "@/db/schema";
import { validateHomeEdit, type HomeEdit } from "@/lib/homes";

/**
 * Update a home's look.
 *
 * TODO(auth): once "Log in with Twitch" exists, only the home's owner may
 * edit it. Until then edits are allowed in development only.
 */
export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/homes/[id]">) {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ error: "Editing requires Twitch login (not built yet)." }, { status: 403 });
  }

  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return Response.json({ error: "Bad home id." }, { status: 400 });

  const body = (await request.json().catch(() => null)) as HomeEdit | null;
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Expected a JSON body." }, { status: 400 });
  }
  // Only accept known string fields.
  const edit: HomeEdit = {};
  for (const key of ["name", "wallColor", "roofColor", "decoration"] as const) {
    if (body[key] !== undefined) {
      if (typeof body[key] !== "string") return Response.json({ error: `${key} must be a string.` }, { status: 400 });
      edit[key] = key === "name" ? body[key]!.trim() : body[key];
    }
  }

  const home = await db.query.homes.findFirst({ where: eq(homes.id, id), with: { citizen: true } });
  if (!home) return Response.json({ error: "Home not found." }, { status: 404 });

  const error = validateHomeEdit(edit, home.citizen.subMonths);
  if (error) return Response.json({ error }, { status: 422 });

  const [updated] = await db
    .update(homes)
    .set({ ...edit, updatedAt: new Date() })
    .where(eq(homes.id, id))
    .returning();

  return Response.json({ home: updated });
}
