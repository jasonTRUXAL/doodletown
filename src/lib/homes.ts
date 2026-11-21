/**
 * Home tiers and what each tier lets a citizen customize.
 * Shared by the API (to validate edits) and the UI (to draw and offer options).
 */

export type TierKey = "tent" | "cottage" | "house" | "townhouse" | "manor" | "castle";

export type Tier = {
  key: TierKey;
  label: string;
  minMonths: number;
  /** Relative drawing size, 1 = smallest. */
  size: number;
  canRecolorWalls: boolean;
  canRecolorRoof: boolean;
  decorations: readonly Decoration[];
};

export const DECORATIONS = ["none", "flowers", "lamp", "flag", "garden", "fountain"] as const;
export type Decoration = (typeof DECORATIONS)[number];

export const TIERS: readonly Tier[] = [
  { key: "tent", label: "Tent", minMonths: 0, size: 0.6, canRecolorWalls: true, canRecolorRoof: false, decorations: ["none"] },
  { key: "cottage", label: "Cottage", minMonths: 1, size: 0.75, canRecolorWalls: true, canRecolorRoof: true, decorations: ["none", "flowers"] },
  { key: "house", label: "House", minMonths: 3, size: 0.85, canRecolorWalls: true, canRecolorRoof: true, decorations: ["none", "flowers", "lamp"] },
  { key: "townhouse", label: "Townhouse", minMonths: 6, size: 0.95, canRecolorWalls: true, canRecolorRoof: true, decorations: ["none", "flowers", "lamp", "flag"] },
  { key: "manor", label: "Manor", minMonths: 12, size: 1.05, canRecolorWalls: true, canRecolorRoof: true, decorations: ["none", "flowers", "lamp", "flag", "garden"] },
  { key: "castle", label: "Castle", minMonths: 24, size: 1.15, canRecolorWalls: true, canRecolorRoof: true, decorations: [...DECORATIONS] },
];

export function tierFor(subMonths: number): Tier {
  let current = TIERS[0];
  for (const tier of TIERS) if (subMonths >= tier.minMonths) current = tier;
  return current;
}

export function nextTier(subMonths: number): Tier | undefined {
  return TIERS.find((t) => t.minMonths > subMonths);
}

const HEX = /^#[0-9a-fA-F]{6}$/;
export const MAX_HOME_NAME = 32;

export type HomeEdit = {
  name?: string;
  wallColor?: string;
  roofColor?: string;
  decoration?: string;
};

/** Returns an error message, or null when the edit is allowed for this tier. */
export function validateHomeEdit(edit: HomeEdit, subMonths: number): string | null {
  const tier = tierFor(subMonths);
  if (edit.name !== undefined) {
    const name = edit.name.trim();
    if (name.length === 0 || name.length > MAX_HOME_NAME)
      return `Name must be 1-${MAX_HOME_NAME} characters.`;
  }
  if (edit.wallColor !== undefined) {
    if (!tier.canRecolorWalls) return `A ${tier.label} can't change wall color.`;
    if (!HEX.test(edit.wallColor)) return "Wall color must look like #a1b2c3.";
  }
  if (edit.roofColor !== undefined) {
    if (!tier.canRecolorRoof) return `A ${tier.label} can't change roof color.`;
    if (!HEX.test(edit.roofColor)) return "Roof color must look like #a1b2c3.";
  }
  if (edit.decoration !== undefined) {
    if (!(tier.decorations as readonly string[]).includes(edit.decoration))
      return `A ${tier.label} can't have a ${edit.decoration}.`;
  }
  return null;
}
