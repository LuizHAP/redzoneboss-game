CREATE TABLE "injuries" (
	"id" text PRIMARY KEY NOT NULL,
	"career_id" text NOT NULL,
	"season_id" text NOT NULL,
	"game_id" text NOT NULL,
	"player_id" text NOT NULL,
	"team_id" text NOT NULL,
	"week" integer NOT NULL,
	"name" text NOT NULL,
	"season_ending" boolean DEFAULT false NOT NULL,
	"weeks_out" integer NOT NULL,
	"weeks_left" integer NOT NULL,
	"counted_week" integer NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"starter" boolean NOT NULL,
	"ir_week" integer,
	"created_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "injuries_game_player_key" UNIQUE("game_id","player_id"),
	CONSTRAINT "injuries_name_check" CHECK ("injuries"."name" IN ('ankle', 'hamstring', 'concussion', 'shoulder', 'knee', 'torn ACL')),
	CONSTRAINT "injuries_status_check" CHECK ("injuries"."status" IN ('open', 'healed'))
);
--> statement-breakpoint
ALTER TABLE "injuries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "decided_plays" ADD COLUMN "injuries" jsonb;--> statement-breakpoint
ALTER TABLE "injuries" ADD CONSTRAINT "injuries_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "injuries" ADD CONSTRAINT "injuries_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "injuries" ADD CONSTRAINT "injuries_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "injuries" ADD CONSTRAINT "injuries_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "injuries" ADD CONSTRAINT "injuries_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "injuries_career_open_team_idx" ON "injuries" USING btree ("career_id","status","team_id");--> statement-breakpoint
CREATE INDEX "injuries_career_player_idx" ON "injuries" USING btree ("career_id","player_id");--> statement-breakpoint
CREATE INDEX "injuries_season_week_idx" ON "injuries" USING btree ("season_id","week");