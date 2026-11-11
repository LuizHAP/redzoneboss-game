CREATE TABLE IF NOT EXISTS "career_game_points" (
	"id" text PRIMARY KEY NOT NULL,
	"career_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"season_id" text NOT NULL,
	"team_id" text NOT NULL,
	"game_id" text NOT NULL,
	"season_week" integer NOT NULL,
	"playoff" boolean NOT NULL,
	"base" integer NOT NULL,
	"bonus" integer NOT NULL,
	"multiplier" integer NOT NULL,
	"rating_gap" integer NOT NULL,
	"points" integer NOT NULL,
	"recorded_at" text DEFAULT now()::text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "career_game_points" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "show_in_ranking" boolean DEFAULT true NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_game_points" ADD CONSTRAINT "career_game_points_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_game_points" ADD CONSTRAINT "career_game_points_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_game_points" ADD CONSTRAINT "career_game_points_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_game_points" ADD CONSTRAINT "career_game_points_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_game_points" ADD CONSTRAINT "career_game_points_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "career_game_points_game_unique" ON "career_game_points" USING btree ("career_id","game_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "career_game_points_recorded_idx" ON "career_game_points" USING btree ("recorded_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "career_game_points_user_idx" ON "career_game_points" USING btree ("user_id");