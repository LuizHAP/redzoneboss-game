CREATE TABLE IF NOT EXISTS "offseason_player_changes" (
	"season_id" text NOT NULL,
	"player_id" text NOT NULL,
	"team_id" text,
	"age" integer NOT NULL,
	"rating_before" integer NOT NULL,
	"rating_after" integer NOT NULL,
	"retired" boolean DEFAULT false NOT NULL,
	"replaced_by" text,
	CONSTRAINT "offseason_player_changes_season_id_player_id_pk" PRIMARY KEY("season_id","player_id")
);
--> statement-breakpoint
ALTER TABLE "offseason_player_changes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "players" DROP CONSTRAINT "players_status_check";--> statement-breakpoint
ALTER TABLE "career_players" DROP CONSTRAINT "career_players_status_check";--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "career_id" text;--> statement-breakpoint
ALTER TABLE "team_stats" ADD COLUMN "playoff_seed" integer;--> statement-breakpoint
ALTER TABLE "team_stats" ADD COLUMN "playoff_finish" text;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "playoff_round" text;--> statement-breakpoint
ALTER TABLE "career_players" ADD COLUMN "age" integer;--> statement-breakpoint
ALTER TABLE "career_players" ADD COLUMN "experience" integer;--> statement-breakpoint
ALTER TABLE "career_players" ADD COLUMN "overall_rating" integer;--> statement-breakpoint
-- Existing careers start from the league's values. Nullable: the site still running when this
-- migration lands starts careers without these columns, and readers fall back to players.
UPDATE "career_players" SET "age" = "players"."age", "experience" = "players"."experience", "overall_rating" = "players"."overall_rating" FROM "players" WHERE "players"."id" = "career_players"."player_id";--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "offseason_player_changes" ADD CONSTRAINT "offseason_player_changes_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "offseason_player_changes" ADD CONSTRAINT "offseason_player_changes_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "offseason_player_changes" ADD CONSTRAINT "offseason_player_changes_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "offseason_player_changes" ADD CONSTRAINT "offseason_player_changes_replaced_by_players_id_fk" FOREIGN KEY ("replaced_by") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "offseason_player_changes_season_team_idx" ON "offseason_player_changes" USING btree ("season_id","team_id");--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "players" ADD CONSTRAINT "players_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "players_career_idx" ON "players" USING btree ("career_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "games_season_round_idx" ON "games" USING btree ("season_id","playoff_round");--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_status_check" CHECK ("players"."status" IN ('active', 'inactive', 'injured_reserve', 'practice_squad', 'free_agent', 'suspended', 'retired'));--> statement-breakpoint
ALTER TABLE "team_stats" ADD CONSTRAINT "team_stats_playoff_finish_check" CHECK ("team_stats"."playoff_finish" IN ('wild_card', 'divisional', 'conference', 'super_bowl', 'champion'));--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_playoff_round_check" CHECK ("games"."playoff_round" IN ('wild_card', 'divisional', 'conference', 'super_bowl'));--> statement-breakpoint
ALTER TABLE "career_players" ADD CONSTRAINT "career_players_status_check" CHECK ("career_players"."status" IN ('active', 'inactive', 'injured_reserve', 'practice_squad', 'free_agent', 'suspended', 'retired'));--> statement-breakpoint
-- The 2026 schedule fills weeks 1-16; week 17 is its last regular-season week, with no games.
UPDATE "seasons" SET "total_weeks" = 17 WHERE "year" = 2026;
