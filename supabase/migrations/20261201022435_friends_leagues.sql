CREATE TABLE "league_seats" (
	"league_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"team_id" text NOT NULL,
	"taken_at" timestamp with time zone DEFAULT now() NOT NULL,
	"playing" boolean DEFAULT true NOT NULL,
	"ready_week" integer,
	"ready_at" timestamp with time zone,
	CONSTRAINT "league_seats_league_id_user_id_pk" PRIMARY KEY("league_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "league_seats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "league_week_closes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"league_id" uuid NOT NULL,
	"week" integer NOT NULL,
	"via" text NOT NULL,
	"claimed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	"humans" smallint,
	"humans_ready" smallint,
	"ai_team_ids" text[] DEFAULT '{}' NOT NULL,
	CONSTRAINT "league_week_closes_via_check" CHECK ("league_week_closes"."via" IN ('all_ready', 'deadline', 'owner'))
);
--> statement-breakpoint
ALTER TABLE "league_week_closes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "leagues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"status" text DEFAULT 'lobby' NOT NULL,
	"deadline_minutes" smallint DEFAULT 1260 NOT NULL,
	"time_zone" text NOT NULL,
	"week_opened_at" timestamp with time zone,
	"deadline_at" timestamp with time zone,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "leagues_status_check" CHECK ("leagues"."status" IN ('lobby', 'running', 'complete')),
	CONSTRAINT "leagues_deadline_check" CHECK ("leagues"."deadline_minutes" BETWEEN 0 AND 1439),
	CONSTRAINT "leagues_time_zone_check" CHECK (char_length("leagues"."time_zone") BETWEEN 1 AND 64)
);
--> statement-breakpoint
ALTER TABLE "leagues" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "careers" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "careers" ADD COLUMN "league_id" uuid;--> statement-breakpoint
ALTER TABLE "league_seats" ADD CONSTRAINT "league_seats_league_id_leagues_id_fk" FOREIGN KEY ("league_id") REFERENCES "public"."leagues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league_seats" ADD CONSTRAINT "league_seats_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league_seats" ADD CONSTRAINT "league_seats_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "league_week_closes" ADD CONSTRAINT "league_week_closes_league_id_leagues_id_fk" FOREIGN KEY ("league_id") REFERENCES "public"."leagues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leagues" ADD CONSTRAINT "leagues_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "league_seats_club_unique" ON "league_seats" USING btree ("league_id","team_id");--> statement-breakpoint
CREATE UNIQUE INDEX "league_seats_one_per_account" ON "league_seats" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "league_week_closes_week_unique" ON "league_week_closes" USING btree ("league_id","week");--> statement-breakpoint
CREATE UNIQUE INDEX "leagues_group_id_unique" ON "leagues" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "leagues_due_idx" ON "leagues" USING btree ("deadline_at") WHERE "leagues"."status" = 'running';--> statement-breakpoint
ALTER TABLE "careers" ADD CONSTRAINT "careers_league_id_leagues_id_fk" FOREIGN KEY ("league_id") REFERENCES "public"."leagues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "careers_league_id_unique" ON "careers" USING btree ("league_id") WHERE "careers"."league_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "careers" ADD CONSTRAINT "careers_world_owner_check" CHECK (("careers"."user_id" IS NOT NULL AND "careers"."league_id" IS NULL) OR ("careers"."user_id" IS NULL AND "careers"."league_id" IS NOT NULL));