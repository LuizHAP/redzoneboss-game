CREATE TABLE IF NOT EXISTS "career_press_questions" (
	"id" text PRIMARY KEY NOT NULL,
	"career_id" text NOT NULL,
	"season_id" text NOT NULL,
	"team_id" text NOT NULL,
	"week" integer NOT NULL,
	"kind" text NOT NULL,
	"facts" jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"tone" text,
	"owner_delta" integer,
	"fans_delta" integer,
	"locker_room_delta" integer,
	"repeats" integer,
	"applied" boolean DEFAULT false NOT NULL,
	"created_at" text DEFAULT now()::text NOT NULL,
	"answered_at" text,
	CONSTRAINT "career_press_questions_kind_check" CHECK ("career_press_questions"."kind" IN ('first_game', 'after_win', 'after_loss', 'blowout_win', 'blowout_loss', 'win_streak', 'loss_streak')),
	CONSTRAINT "career_press_questions_status_check" CHECK ("career_press_questions"."status" IN ('pending', 'answered', 'expired'))
);
--> statement-breakpoint
ALTER TABLE "career_press_questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_press_questions" ADD CONSTRAINT "career_press_questions_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_press_questions" ADD CONSTRAINT "career_press_questions_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "career_press_questions" ADD CONSTRAINT "career_press_questions_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "career_press_questions_one_pending" ON "career_press_questions" USING btree ("career_id") WHERE "career_press_questions"."status" = 'pending';--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "career_press_questions_career_idx" ON "career_press_questions" USING btree ("career_id","created_at");