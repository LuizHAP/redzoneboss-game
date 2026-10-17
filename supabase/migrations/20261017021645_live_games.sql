CREATE TABLE IF NOT EXISTS "decided_plays" (
	"game_id" text NOT NULL,
	"ordinal" integer NOT NULL,
	"elapsed_start" integer NOT NULL,
	"row" jsonb NOT NULL,
	"home_score" integer NOT NULL,
	"away_score" integer NOT NULL,
	"quarter" integer NOT NULL,
	"time_remaining" integer NOT NULL,
	"is_final" boolean DEFAULT false NOT NULL,
	"highlight" jsonb,
	"last_scoring_team" text,
	"revealed" boolean DEFAULT false NOT NULL,
	CONSTRAINT "decided_plays_game_id_ordinal_pk" PRIMARY KEY("game_id","ordinal")
);
--> statement-breakpoint
ALTER TABLE "decided_plays" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "live_games" (
	"game_id" text PRIMARY KEY NOT NULL,
	"snap" integer NOT NULL,
	"situation" jsonb NOT NULL,
	"answer" jsonb,
	"updated_at" text DEFAULT now()::text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "live_games" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "decided_plays" ADD CONSTRAINT "decided_plays_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "live_games" ADD CONSTRAINT "live_games_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "decided_plays_reveal_idx" ON "decided_plays" USING btree ("game_id","revealed","elapsed_start");