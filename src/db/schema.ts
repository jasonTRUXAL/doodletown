import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/** A viewer of the streamer. One citizen per Twitch account. */
export const citizens = pgTable("citizens", {
  id: serial("id").primaryKey(),
  twitchId: text("twitch_id").notNull().unique(),
  login: text("login").notNull().unique(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  /** Cumulative months subscribed. Drives the home's tier. */
  subMonths: integer("sub_months").notNull().default(0),
  /** 0 = not subscribed, otherwise Twitch tier 1, 2 or 3. */
  subTier: integer("sub_tier").notNull().default(0),
  followedAt: timestamp("followed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Each citizen owns exactly one home on a plot of the town grid. */
export const homes = pgTable(
  "homes",
  {
    id: serial("id").primaryKey(),
    citizenId: integer("citizen_id")
      .notNull()
      .unique()
      .references(() => citizens.id, { onDelete: "cascade" }),
    plotX: integer("plot_x").notNull(),
    plotY: integer("plot_y").notNull(),
    name: text("name").notNull(),
    wallColor: text("wall_color").notNull().default("#f4e1c1"),
    roofColor: text("roof_color").notNull().default("#b5523b"),
    decoration: text("decoration").notNull().default("none"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("homes_plot_idx").on(t.plotX, t.plotY)],
);

export const citizensRelations = relations(citizens, ({ one }) => ({
  home: one(homes, { fields: [citizens.id], references: [homes.citizenId] }),
}));

export const homesRelations = relations(homes, ({ one }) => ({
  citizen: one(citizens, {
    fields: [homes.citizenId],
    references: [citizens.id],
  }),
}));

export type Citizen = typeof citizens.$inferSelect;
export type Home = typeof homes.$inferSelect;
