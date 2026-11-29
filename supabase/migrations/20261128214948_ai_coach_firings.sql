CREATE TABLE "career_employed_offers" (
	"id" text PRIMARY KEY NOT NULL,
	"career_id" text NOT NULL,
	"season_id" text NOT NULL,
	"team_id" text NOT NULL,
	"strength_rank" integer NOT NULL,
	"own_strength_rank" integer NOT NULL,
	"wins" integer NOT NULL,
	"losses" integer NOT NULL,
	"ties" integer NOT NULL,
	"goal" text NOT NULL,
	"job_score" integer NOT NULL,
	"status" text DEFAULT 'waiting' NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	"answered_at" text,
	"moved_at" text,
	CONSTRAINT "career_employed_offers_goal_check" CHECK ("career_employed_offers"."goal" IN ('contend', 'playoffs', 'above_500', 'rebuild')),
	CONSTRAINT "career_employed_offers_status_check" CHECK ("career_employed_offers"."status" IN ('waiting', 'taken', 'declined', 'expired'))
);
--> statement-breakpoint
ALTER TABLE "career_employed_offers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "coach_firings" (
	"id" text PRIMARY KEY NOT NULL,
	"season_id" text NOT NULL,
	"team_id" text NOT NULL,
	"week" integer NOT NULL,
	"reason" text NOT NULL,
	"wins" integer NOT NULL,
	"losses" integer NOT NULL,
	"ties" integer NOT NULL,
	"goal" text NOT NULL,
	"owner" integer NOT NULL,
	"fans" integer NOT NULL,
	"locker_room" integer NOT NULL,
	"job_score" integer NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "coach_firings_reason_check" CHECK ("coach_firings"."reason" IN ('job_score', 'owner')),
	CONSTRAINT "coach_firings_goal_check" CHECK ("coach_firings"."goal" IN ('contend', 'playoffs', 'above_500', 'rebuild')),
	CONSTRAINT "coach_firings_trust_range_check" CHECK ("coach_firings"."owner" between 0 and 100 and "coach_firings"."fans" between 0 and 100 and "coach_firings"."locker_room" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "coach_firings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "career_employed_offers" ADD CONSTRAINT "career_employed_offers_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_employed_offers" ADD CONSTRAINT "career_employed_offers_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_employed_offers" ADD CONSTRAINT "career_employed_offers_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_firings" ADD CONSTRAINT "coach_firings_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_firings" ADD CONSTRAINT "coach_firings_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "career_employed_offers_career_season_unique" ON "career_employed_offers" USING btree ("career_id","season_id");--> statement-breakpoint
CREATE INDEX "career_employed_offers_season_id_idx" ON "career_employed_offers" USING btree ("season_id");--> statement-breakpoint
CREATE INDEX "career_employed_offers_team_id_idx" ON "career_employed_offers" USING btree ("team_id");--> statement-breakpoint
CREATE UNIQUE INDEX "coach_firings_season_team_unique" ON "coach_firings" USING btree ("season_id","team_id");--> statement-breakpoint
CREATE INDEX "coach_firings_team_id_idx" ON "coach_firings" USING btree ("team_id");