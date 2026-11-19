CREATE TABLE IF NOT EXISTS "draft_picks" (
	"draft_id" text NOT NULL,
	"overall" integer NOT NULL,
	"round" integer NOT NULL,
	"pick_in_round" integer NOT NULL,
	"team_id" text NOT NULL,
	"outcome" text DEFAULT 'pending' NOT NULL,
	"prospect_id" text,
	"made_by" text,
	"pass_reason" text,
	CONSTRAINT "draft_picks_draft_id_overall_pk" PRIMARY KEY("draft_id","overall"),
	CONSTRAINT "draft_picks_outcome_check" CHECK ("draft_picks"."outcome" IN ('pending', 'drafted', 'passed')),
	CONSTRAINT "draft_picks_made_by_check" CHECK ("draft_picks"."made_by" IN ('coach', 'auto', 'ai')),
	CONSTRAINT "draft_picks_pass_reason_check" CHECK ("draft_picks"."pass_reason" IN ('no_cap_space', 'coach'))
);
--> statement-breakpoint
ALTER TABLE "draft_picks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "draft_prospects" (
	"draft_id" text NOT NULL,
	"id" text NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"position" text NOT NULL,
	"age" integer NOT NULL,
	"height" integer NOT NULL,
	"weight" integer NOT NULL,
	"college" text NOT NULL,
	"overall_rating" integer NOT NULL,
	"potential" text NOT NULL,
	"range_low" integer NOT NULL,
	"range_high" integer NOT NULL,
	"rank" integer NOT NULL,
	"drafted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "draft_prospects_draft_id_id_pk" PRIMARY KEY("draft_id","id"),
	CONSTRAINT "draft_prospects_position_check" CHECK ("draft_prospects"."position" IN ('QB', 'RB', 'FB', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT', 'DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS', 'K', 'P', 'LS')),
	CONSTRAINT "draft_prospects_potential_check" CHECK ("draft_prospects"."potential" IN ('A+', 'A', 'B+', 'B', 'C+', 'C', 'D'))
);
--> statement-breakpoint
ALTER TABLE "draft_prospects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "drafts" (
	"id" text PRIMARY KEY NOT NULL,
	"career_id" text NOT NULL,
	"season_id" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"current_pick" integer DEFAULT 1 NOT NULL,
	"total_picks" integer NOT NULL,
	"trimmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "drafts_career_season_unique" UNIQUE("career_id","season_id"),
	CONSTRAINT "drafts_status_check" CHECK ("drafts"."status" IN ('open', 'complete'))
);
--> statement-breakpoint
ALTER TABLE "drafts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "draft_picks" ADD CONSTRAINT "draft_picks_draft_id_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "public"."drafts"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "draft_picks" ADD CONSTRAINT "draft_picks_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "draft_prospects" ADD CONSTRAINT "draft_prospects_draft_id_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "public"."drafts"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "drafts" ADD CONSTRAINT "drafts_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "drafts" ADD CONSTRAINT "drafts_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "draft_picks_team_idx" ON "draft_picks" USING btree ("draft_id","team_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "draft_picks_prospect_unique" ON "draft_picks" USING btree ("draft_id","prospect_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "draft_prospects_board_idx" ON "draft_prospects" USING btree ("draft_id","drafted","rank");