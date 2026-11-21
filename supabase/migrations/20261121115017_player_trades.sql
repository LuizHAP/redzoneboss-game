CREATE TABLE "career_trade_players" (
	"trade_id" text NOT NULL,
	"player_id" text NOT NULL,
	"from_team_id" text NOT NULL,
	CONSTRAINT "career_trade_players_trade_id_player_id_pk" PRIMARY KEY("trade_id","player_id")
);
--> statement-breakpoint
ALTER TABLE "career_trade_players" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "career_trades" (
	"id" text PRIMARY KEY NOT NULL,
	"career_id" text NOT NULL,
	"season_id" text NOT NULL,
	"week" integer NOT NULL,
	"team_id" text NOT NULL,
	"proposed_by" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_after_week" integer,
	"created_at" text DEFAULT now()::text NOT NULL,
	"decided_at" text,
	CONSTRAINT "career_trades_proposed_by_check" CHECK ("career_trades"."proposed_by" IN ('coach', 'ai')),
	CONSTRAINT "career_trades_status_check" CHECK ("career_trades"."status" IN ('pending', 'accepted', 'declined', 'expired')),
	CONSTRAINT "career_trades_coach_accepted_check" CHECK ("career_trades"."proposed_by" <> 'coach' OR "career_trades"."status" = 'accepted')
);
--> statement-breakpoint
ALTER TABLE "career_trades" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "career_trade_players" ADD CONSTRAINT "career_trade_players_trade_id_career_trades_id_fk" FOREIGN KEY ("trade_id") REFERENCES "public"."career_trades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_trade_players" ADD CONSTRAINT "career_trade_players_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_trade_players" ADD CONSTRAINT "career_trade_players_from_team_id_teams_id_fk" FOREIGN KEY ("from_team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_trades" ADD CONSTRAINT "career_trades_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_trades" ADD CONSTRAINT "career_trades_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_trades" ADD CONSTRAINT "career_trades_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "career_trades_career_status_idx" ON "career_trades" USING btree ("career_id","status");