CREATE TABLE "citizens" (
	"id" serial PRIMARY KEY NOT NULL,
	"twitch_id" text NOT NULL,
	"login" text NOT NULL,
	"display_name" text NOT NULL,
	"avatar_url" text,
	"sub_months" integer DEFAULT 0 NOT NULL,
	"sub_tier" integer DEFAULT 0 NOT NULL,
	"followed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "citizens_twitch_id_unique" UNIQUE("twitch_id"),
	CONSTRAINT "citizens_login_unique" UNIQUE("login")
);
--> statement-breakpoint
CREATE TABLE "homes" (
	"id" serial PRIMARY KEY NOT NULL,
	"citizen_id" integer NOT NULL,
	"plot_x" integer NOT NULL,
	"plot_y" integer NOT NULL,
	"name" text NOT NULL,
	"wall_color" text DEFAULT '#f4e1c1' NOT NULL,
	"roof_color" text DEFAULT '#b5523b' NOT NULL,
	"decoration" text DEFAULT 'none' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "homes_citizen_id_unique" UNIQUE("citizen_id")
);
--> statement-breakpoint
ALTER TABLE "homes" ADD CONSTRAINT "homes_citizen_id_citizens_id_fk" FOREIGN KEY ("citizen_id") REFERENCES "public"."citizens"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "homes_plot_idx" ON "homes" USING btree ("plot_x","plot_y");