CREATE TABLE IF NOT EXISTS "league_identity" (
	"id" text PRIMARY KEY NOT NULL,
	"league_name" text NOT NULL,
	"league_short_name" text NOT NULL,
	"afc_name" text NOT NULL,
	"nfc_name" text NOT NULL,
	"afc_full_name" text NOT NULL,
	"nfc_full_name" text NOT NULL,
	"final_game_name" text NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "league_identity" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "league_identity_read" ON "league_identity" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);