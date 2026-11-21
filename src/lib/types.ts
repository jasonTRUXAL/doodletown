import type { Home } from "@/db/schema";
import type { TierKey } from "./homes";

/** Shape returned by GET /api/town (dates arrive as ISO strings). */
export type TownCitizen = {
  id: number;
  login: string;
  displayName: string;
  avatarUrl: string | null;
  subMonths: number;
  subTier: number;
  followedAt: string | null;
  tier: TierKey;
  home: Omit<Home, "updatedAt"> & { updatedAt: string };
};
