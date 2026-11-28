CREATE TABLE "season_card_creations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "season_card_creations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "season_cards" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"career_id" text NOT NULL,
	"season_id" text NOT NULL,
	"username" text NOT NULL,
	"year" integer NOT NULL,
	"wins" integer NOT NULL,
	"losses" integer NOT NULL,
	"ties" integer NOT NULL,
	"points_for" integer NOT NULL,
	"points_against" integer NOT NULL,
	"finish" text NOT NULL,
	"city" text NOT NULL,
	"ranking_position" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "season_cards_finish_check" CHECK ("season_cards"."finish" IN ('wild_card', 'divisional', 'conference', 'super_bowl', 'champion', 'missed'))
);
--> statement-breakpoint
ALTER TABLE "season_cards" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "season_card_creations" ADD CONSTRAINT "season_card_creations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season_cards" ADD CONSTRAINT "season_cards_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season_cards" ADD CONSTRAINT "season_cards_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season_cards" ADD CONSTRAINT "season_cards_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "season_card_creations_user_created_idx" ON "season_card_creations" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "season_cards_career_season_unique" ON "season_cards" USING btree ("career_id","season_id");--> statement-breakpoint
CREATE INDEX "season_cards_user_id_idx" ON "season_cards" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "season_cards_season_id_idx" ON "season_cards" USING btree ("season_id");