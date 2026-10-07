CREATE TABLE IF NOT EXISTS "stadiums" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"capacity" integer NOT NULL,
	"surface_type" text NOT NULL,
	"roof_type" text NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "stadiums_surface_type_check" CHECK ("stadiums"."surface_type" IN ('grass', 'turf')),
	CONSTRAINT "stadiums_roof_type_check" CHECK ("stadiums"."roof_type" IN ('open', 'dome', 'retractable'))
);
--> statement-breakpoint
ALTER TABLE "stadiums" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "teams" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"abbreviation" text NOT NULL,
	"conference" text NOT NULL,
	"division" text NOT NULL,
	"logo_url" text,
	"primary_color" text NOT NULL,
	"secondary_color" text NOT NULL,
	"stadium_id" text NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "teams_abbreviation_unique" UNIQUE("abbreviation"),
	CONSTRAINT "teams_conference_check" CHECK ("teams"."conference" IN ('AFC', 'NFC')),
	CONSTRAINT "teams_division_check" CHECK ("teams"."division" IN ('North', 'South', 'East', 'West'))
);
--> statement-breakpoint
ALTER TABLE "teams" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "players" (
	"id" text PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"position" text NOT NULL,
	"team_id" text,
	"number" integer NOT NULL,
	"age" integer NOT NULL,
	"height" integer NOT NULL,
	"weight" integer NOT NULL,
	"college" text NOT NULL,
	"experience" integer DEFAULT 0 NOT NULL,
	"overall_rating" integer NOT NULL,
	"salary" double precision NOT NULL,
	"contract_years" integer NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"is_starter" boolean DEFAULT false NOT NULL,
	"depth_chart_position" integer DEFAULT 1,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "players_position_check" CHECK ("players"."position" IN ('QB', 'RB', 'FB', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT', 'DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS', 'K', 'P', 'LS')),
	CONSTRAINT "players_status_check" CHECK ("players"."status" IN ('active', 'inactive', 'injured_reserve', 'practice_squad', 'free_agent', 'suspended'))
);
--> statement-breakpoint
ALTER TABLE "players" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "player_attributes" (
	"player_id" text PRIMARY KEY NOT NULL,
	"speed" integer DEFAULT 50 NOT NULL,
	"strength" integer DEFAULT 50 NOT NULL,
	"agility" integer DEFAULT 50 NOT NULL,
	"stamina" integer DEFAULT 50 NOT NULL,
	"change_of_direction" integer DEFAULT 50 NOT NULL,
	"injury" integer DEFAULT 50 NOT NULL,
	"arm_strength" integer,
	"accuracy" integer,
	"vision" integer,
	"composure" integer,
	"scrambling" integer,
	"decision_making" integer,
	"power" integer,
	"elusiveness" integer,
	"catching" integer,
	"rb_pass_blocking" integer,
	"route_running" integer,
	"release" integer,
	"yac" integer,
	"jump_ball" integer,
	"blocking" integer,
	"run_blocking" integer,
	"pass_blocking" integer,
	"pass_rush" integer,
	"run_stop" integer,
	"tackling" integer,
	"coverage" integer,
	"awareness" integer,
	"ball_hawk" integer,
	"press" integer,
	"kick_power" integer,
	"kick_accuracy" integer,
	"clutch" integer,
	"hang_time" integer,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "player_attributes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "player_stats" (
	"player_id" text NOT NULL,
	"season_id" text NOT NULL,
	"games_played" integer DEFAULT 0 NOT NULL,
	"passing_yards" integer DEFAULT 0,
	"passing_touchdowns" integer DEFAULT 0,
	"interceptions" integer DEFAULT 0,
	"completions" integer DEFAULT 0,
	"attempts" integer DEFAULT 0,
	"rushing_yards" integer DEFAULT 0,
	"rushing_touchdowns" integer DEFAULT 0,
	"carries" integer DEFAULT 0,
	"receiving_yards" integer DEFAULT 0,
	"receiving_touchdowns" integer DEFAULT 0,
	"receptions" integer DEFAULT 0,
	"targets" integer DEFAULT 0,
	"tackles" integer DEFAULT 0,
	"sacks" integer DEFAULT 0,
	"forced_fumbles" integer DEFAULT 0,
	"defensive_interceptions" integer DEFAULT 0,
	"field_goals_made" integer DEFAULT 0,
	"field_goals_attempted" integer DEFAULT 0,
	"extra_points_made" integer DEFAULT 0,
	"extra_points_attempted" integer DEFAULT 0,
	"punts" integer DEFAULT 0,
	"punt_yards" integer DEFAULT 0,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "player_stats_player_id_season_id_pk" PRIMARY KEY("player_id","season_id")
);
--> statement-breakpoint
ALTER TABLE "player_stats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "seasons" (
	"id" text PRIMARY KEY NOT NULL,
	"year" integer NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'upcoming' NOT NULL,
	"start_date" text,
	"end_date" text,
	"current_week" integer DEFAULT 0,
	"total_weeks" integer DEFAULT 18 NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "seasons_year_unique" UNIQUE("year"),
	CONSTRAINT "seasons_status_check" CHECK ("seasons"."status" IN ('upcoming', 'preseason', 'regular', 'playoffs', 'completed'))
);
--> statement-breakpoint
ALTER TABLE "seasons" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "team_stats" (
	"team_id" text NOT NULL,
	"season_id" text NOT NULL,
	"wins" integer DEFAULT 0 NOT NULL,
	"losses" integer DEFAULT 0 NOT NULL,
	"ties" integer DEFAULT 0 NOT NULL,
	"points_for" integer DEFAULT 0 NOT NULL,
	"points_against" integer DEFAULT 0 NOT NULL,
	"division_rank" integer,
	"conference_rank" integer,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "team_stats_team_id_season_id_pk" PRIMARY KEY("team_id","season_id")
);
--> statement-breakpoint
ALTER TABLE "team_stats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "games" (
	"id" text PRIMARY KEY NOT NULL,
	"home_team_id" text NOT NULL,
	"away_team_id" text NOT NULL,
	"stadium_id" text NOT NULL,
	"season_id" text NOT NULL,
	"scheduled_date" text NOT NULL,
	"week" integer NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"home_score" integer DEFAULT 0 NOT NULL,
	"away_score" integer DEFAULT 0 NOT NULL,
	"quarter" integer DEFAULT 0 NOT NULL,
	"time_remaining" text DEFAULT '15:00',
	"possession" text,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "games_status_check" CHECK ("games"."status" IN ('scheduled', 'in_progress', 'completed', 'postponed'))
);
--> statement-breakpoint
ALTER TABLE "games" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "plays" (
	"id" text PRIMARY KEY NOT NULL,
	"sequence" integer GENERATED ALWAYS AS IDENTITY (sequence name "plays_sequence_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"game_id" text NOT NULL,
	"quarter" integer NOT NULL,
	"time" text NOT NULL,
	"down" integer NOT NULL,
	"distance" integer NOT NULL,
	"yard_line" integer NOT NULL,
	"play_type" text NOT NULL,
	"result" text NOT NULL,
	"yards_gained" integer DEFAULT 0 NOT NULL,
	"player_id" text,
	"secondary_player_id" text,
	"defensive_player_id" text,
	"description" text NOT NULL,
	"team_id" text NOT NULL,
	"is_scoring" boolean DEFAULT false NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "plays_play_type_check" CHECK ("plays"."play_type" IN ('run', 'pass', 'punt', 'field_goal', 'kickoff', 'extra_point', 'two_point_conversion', 'kneel', 'spike', 'screen', 'draw', 'play_action', 'qb_sneak'))
);
--> statement-breakpoint
ALTER TABLE "plays" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "team_game_stats" (
	"id" text PRIMARY KEY NOT NULL,
	"game_id" text NOT NULL,
	"team_id" text NOT NULL,
	"total_yards" integer DEFAULT 0 NOT NULL,
	"passing_yards" integer DEFAULT 0 NOT NULL,
	"rushing_yards" integer DEFAULT 0 NOT NULL,
	"passing_touchdowns" integer DEFAULT 0 NOT NULL,
	"rushing_touchdowns" integer DEFAULT 0 NOT NULL,
	"receiving_touchdowns" integer DEFAULT 0 NOT NULL,
	"return_touchdowns" integer DEFAULT 0 NOT NULL,
	"field_goals_made" integer DEFAULT 0 NOT NULL,
	"field_goals_attempted" integer DEFAULT 0 NOT NULL,
	"turnovers" integer DEFAULT 0 NOT NULL,
	"time_of_possession" text DEFAULT '00:00',
	"first_downs" integer DEFAULT 0 NOT NULL,
	"third_down_conversions" integer DEFAULT 0 NOT NULL,
	"third_down_attempts" integer DEFAULT 0 NOT NULL,
	"penalties" integer DEFAULT 0 NOT NULL,
	"penalty_yards" integer DEFAULT 0 NOT NULL,
	"possessions" integer DEFAULT 0 NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "team_game_stats_game_id_team_id_unique" UNIQUE("game_id","team_id")
);
--> statement-breakpoint
ALTER TABLE "team_game_stats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saved_games" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"game_state" text NOT NULL,
	"season_id" text,
	"current_week" integer,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saved_games" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"theme" text DEFAULT 'system' NOT NULL,
	"sound_enabled" boolean DEFAULT true NOT NULL,
	"notifications_enabled" boolean DEFAULT true NOT NULL,
	"auto_save_enabled" boolean DEFAULT true NOT NULL,
	"difficulty_level" text DEFAULT 'pro' NOT NULL,
	"game_speed" text DEFAULT 'normal' NOT NULL,
	"has_completed_tutorial" boolean DEFAULT false NOT NULL,
	"tutorial_progress" text,
	"last_tutorial_step" text,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "user_settings_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "user_settings_theme_check" CHECK ("user_settings"."theme" IN ('light', 'dark', 'system')),
	CONSTRAINT "user_settings_difficulty_level_check" CHECK ("user_settings"."difficulty_level" IN ('rookie', 'pro', 'all_pro', 'all_madden')),
	CONSTRAINT "user_settings_game_speed_check" CHECK ("user_settings"."game_speed" IN ('slow', 'normal', 'fast'))
);
--> statement-breakpoint
ALTER TABLE "user_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"username" text NOT NULL,
	"avatar_url" text,
	"favorite_team_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"phone_number" varchar,
	"profile_picture_url" varchar,
	"date_of_birth" date,
	"last_login_at" timestamp with time zone,
	"display_name" text,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- The real project already had a users table (spec FR-014), which the CREATE above leaves as it
-- is. These bring it to the shape above; on a new database they change nothing.
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "display_name" text;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
DO $$ BEGIN
 IF (SELECT data_type FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'favorite_team_id') = 'uuid' THEN
  -- The old values point to teams this game does not have; its team ids are text.
  ALTER TABLE "users" ALTER COLUMN "favorite_team_id" TYPE text USING NULL;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_email_unique') THEN
  ALTER TABLE "users" ADD CONSTRAINT "users_email_unique" UNIQUE ("email");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_username_unique') THEN
  ALTER TABLE "users" ADD CONSTRAINT "users_username_unique" UNIQUE ("username");
 END IF;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "game_settings" (
	"id" text PRIMARY KEY DEFAULT 'default' NOT NULL,
	"selected_franchise_id" text,
	"selected_franchise_data" text,
	"current_season_id" text,
	"local_storage_migrated" boolean DEFAULT false NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "game_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "league_rules" (
	"id" text PRIMARY KEY NOT NULL,
	"salary_cap" double precision NOT NULL,
	"salary_floor" double precision NOT NULL,
	"rookie_minimum_salary" double precision NOT NULL,
	"veteran_minimum_salary" double precision NOT NULL,
	"active_roster_limit" integer NOT NULL,
	"practice_squad_limit" integer NOT NULL,
	"regular_season_weeks" integer NOT NULL,
	"playoff_wild_cards_per_conference" integer NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "league_rules_salary_cap_check" CHECK ("league_rules"."salary_cap" > 0),
	CONSTRAINT "league_rules_salary_floor_check" CHECK ("league_rules"."salary_floor" > 0 AND "league_rules"."salary_floor" <= "league_rules"."salary_cap"),
	CONSTRAINT "league_rules_rookie_minimum_salary_check" CHECK ("league_rules"."rookie_minimum_salary" > 0),
	CONSTRAINT "league_rules_veteran_minimum_salary_check" CHECK ("league_rules"."veteran_minimum_salary" > 0),
	CONSTRAINT "league_rules_active_roster_limit_check" CHECK ("league_rules"."active_roster_limit" > 0),
	CONSTRAINT "league_rules_practice_squad_limit_check" CHECK ("league_rules"."practice_squad_limit" >= 0),
	CONSTRAINT "league_rules_regular_season_weeks_check" CHECK ("league_rules"."regular_season_weeks" > 0),
	CONSTRAINT "league_rules_playoff_wild_cards_per_conference_check" CHECK ("league_rules"."playoff_wild_cards_per_conference" BETWEEN 0 AND 12)
);
--> statement-breakpoint
ALTER TABLE "league_rules" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "teams" ADD CONSTRAINT "teams_stadium_id_stadiums_id_fk" FOREIGN KEY ("stadium_id") REFERENCES "public"."stadiums"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "players" ADD CONSTRAINT "players_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "player_attributes" ADD CONSTRAINT "player_attributes_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "player_stats" ADD CONSTRAINT "player_stats_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "player_stats" ADD CONSTRAINT "player_stats_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "team_stats" ADD CONSTRAINT "team_stats_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "team_stats" ADD CONSTRAINT "team_stats_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "games" ADD CONSTRAINT "games_home_team_id_teams_id_fk" FOREIGN KEY ("home_team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "games" ADD CONSTRAINT "games_away_team_id_teams_id_fk" FOREIGN KEY ("away_team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "games" ADD CONSTRAINT "games_stadium_id_stadiums_id_fk" FOREIGN KEY ("stadium_id") REFERENCES "public"."stadiums"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "games" ADD CONSTRAINT "games_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "games" ADD CONSTRAINT "games_possession_teams_id_fk" FOREIGN KEY ("possession") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plays" ADD CONSTRAINT "plays_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plays" ADD CONSTRAINT "plays_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "team_game_stats" ADD CONSTRAINT "team_game_stats_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "team_game_stats" ADD CONSTRAINT "team_game_stats_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "saved_games" ADD CONSTRAINT "saved_games_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "users" ADD CONSTRAINT "users_favorite_team_id_teams_id_fk" FOREIGN KEY ("favorite_team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "game_settings" ADD CONSTRAINT "game_settings_selected_franchise_id_teams_id_fk" FOREIGN KEY ("selected_franchise_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "game_settings" ADD CONSTRAINT "game_settings_current_season_id_seasons_id_fk" FOREIGN KEY ("current_season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
