CREATE TABLE IF NOT EXISTS "career_dismissals" (
	"id" text PRIMARY KEY NOT NULL,
	"career_id" text NOT NULL,
	"season_id" text NOT NULL,
	"team_id" text NOT NULL,
	"week" integer NOT NULL,
	"reason" text NOT NULL,
	"owner" integer NOT NULL,
	"fans" integer NOT NULL,
	"locker_room" integer NOT NULL,
	"job_score" integer NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	"resolved_at" text,
	CONSTRAINT "career_dismissals_reason_check" CHECK ("career_dismissals"."reason" IN ('losing_streak', 'black_monday'))
);
--> statement-breakpoint
ALTER TABLE "career_dismissals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "career_job_offers" (
	"id" text PRIMARY KEY NOT NULL,
	"dismissal_id" text NOT NULL,
	"team_id" text NOT NULL,
	"position" integer NOT NULL,
	"strength_rank" integer NOT NULL,
	"wins" integer NOT NULL,
	"losses" integer NOT NULL,
	"ties" integer NOT NULL,
	"goal" text NOT NULL,
	"accepted_at" text,
	CONSTRAINT "career_job_offers_goal_check" CHECK ("career_job_offers"."goal" IN ('contend', 'playoffs', 'above_500', 'rebuild'))
);
--> statement-breakpoint
ALTER TABLE "career_job_offers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "career_job_standings" (
	"id" text PRIMARY KEY NOT NULL,
	"career_id" text NOT NULL,
	"season_id" text NOT NULL,
	"team_id" text NOT NULL,
	"game_id" text NOT NULL,
	"week" integer NOT NULL,
	"owner" integer NOT NULL,
	"fans" integer NOT NULL,
	"locker_room" integer NOT NULL,
	"owner_delta" integer NOT NULL,
	"fans_delta" integer NOT NULL,
	"locker_room_delta" integer NOT NULL,
	"job_score" integer NOT NULL,
	"factors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "career_job_standings_range_check" CHECK ("career_job_standings"."owner" between 0 and 100 and "career_job_standings"."fans" between 0 and 100 and "career_job_standings"."locker_room" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "career_job_standings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "career_season_goals" (
	"career_id" text NOT NULL,
	"season_id" text NOT NULL,
	"team_id" text NOT NULL,
	"goal" text NOT NULL,
	"strength_rank" integer NOT NULL,
	"expected_win_rate" numeric(4, 3) NOT NULL,
	"start_trust" integer DEFAULT 60 NOT NULL,
	CONSTRAINT "career_season_goals_career_id_season_id_team_id_pk" PRIMARY KEY("career_id","season_id","team_id"),
	CONSTRAINT "career_season_goals_goal_check" CHECK ("career_season_goals"."goal" IN ('contend', 'playoffs', 'above_500', 'rebuild'))
);
--> statement-breakpoint
ALTER TABLE "career_season_goals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_dismissals" ADD CONSTRAINT "career_dismissals_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_dismissals" ADD CONSTRAINT "career_dismissals_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_dismissals" ADD CONSTRAINT "career_dismissals_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_job_offers" ADD CONSTRAINT "career_job_offers_dismissal_id_career_dismissals_id_fk" FOREIGN KEY ("dismissal_id") REFERENCES "public"."career_dismissals"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_job_offers" ADD CONSTRAINT "career_job_offers_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_job_standings" ADD CONSTRAINT "career_job_standings_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_job_standings" ADD CONSTRAINT "career_job_standings_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_job_standings" ADD CONSTRAINT "career_job_standings_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_job_standings" ADD CONSTRAINT "career_job_standings_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_season_goals" ADD CONSTRAINT "career_season_goals_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_season_goals" ADD CONSTRAINT "career_season_goals_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_season_goals" ADD CONSTRAINT "career_season_goals_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "career_dismissals_one_open_per_career" ON "career_dismissals" USING btree ("career_id") WHERE "career_dismissals"."resolved_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "career_job_offers_team_unique" ON "career_job_offers" USING btree ("dismissal_id","team_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "career_job_standings_game_unique" ON "career_job_standings" USING btree ("career_id","game_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "career_job_standings_week_idx" ON "career_job_standings" USING btree ("career_id","week");