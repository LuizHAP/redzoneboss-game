CREATE TABLE IF NOT EXISTS "careers" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"team_id" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "careers_status_check" CHECK ("careers"."status" IN ('active', 'ended'))
);
--> statement-breakpoint
ALTER TABLE "careers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "career_players" (
	"career_id" text NOT NULL,
	"player_id" text NOT NULL,
	"team_id" text,
	"status" text DEFAULT 'active' NOT NULL,
	"salary" double precision NOT NULL,
	"contract_years" integer NOT NULL,
	"is_starter" boolean DEFAULT false NOT NULL,
	"depth_chart_position" integer DEFAULT 1,
	CONSTRAINT "career_players_career_id_player_id_pk" PRIMARY KEY("career_id","player_id"),
	CONSTRAINT "career_players_status_check" CHECK ("career_players"."status" IN ('active', 'inactive', 'injured_reserve', 'practice_squad', 'free_agent', 'suspended'))
);
--> statement-breakpoint
ALTER TABLE "career_players" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "seasons" DROP CONSTRAINT "seasons_year_unique";--> statement-breakpoint
ALTER TABLE "seasons" ADD COLUMN "career_id" text;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "careers" ADD CONSTRAINT "careers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "careers" ADD CONSTRAINT "careers_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_players" ADD CONSTRAINT "career_players_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_players" ADD CONSTRAINT "career_players_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_players" ADD CONSTRAINT "career_players_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "careers_one_active_per_user" ON "careers" USING btree ("user_id") WHERE "careers"."status" = 'active';--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "career_players_career_team_idx" ON "career_players" USING btree ("career_id","team_id");--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "seasons" ADD CONSTRAINT "seasons_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "seasons_base_year_unique" ON "seasons" USING btree ("year") WHERE "seasons"."career_id" is null;--> statement-breakpoint
ALTER TABLE "seasons" ADD CONSTRAINT "seasons_career_id_year_unique" UNIQUE("career_id","year");--> statement-breakpoint
-- Every account's email, phone and date of birth were readable by anyone through the data API.
DROP POLICY IF EXISTS "users_select_public" ON "public"."users";
