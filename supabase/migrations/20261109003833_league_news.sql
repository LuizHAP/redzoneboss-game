CREATE TABLE IF NOT EXISTS "league_news" (
	"id" text PRIMARY KEY NOT NULL,
	"season_id" text NOT NULL,
	"week" integer NOT NULL,
	"type" text NOT NULL,
	"importance" integer NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"team_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"player_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"game_id" text,
	"dedupe_key" text NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "league_news_dedupe_key_unique" UNIQUE("dedupe_key"),
	CONSTRAINT "league_news_importance_check" CHECK ("league_news"."importance" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE "league_news" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "league_news" ADD CONSTRAINT "league_news_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "league_news_season_week_idx" ON "league_news" USING btree ("season_id","week","importance");