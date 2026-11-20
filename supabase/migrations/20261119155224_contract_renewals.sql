ALTER TABLE "career_players" ADD COLUMN "renewal_salary" double precision;--> statement-breakpoint
ALTER TABLE "career_players" ADD COLUMN "renewal_years" integer;--> statement-breakpoint
ALTER TABLE "career_players" ADD COLUMN "renewal_refusal" text;--> statement-breakpoint
ALTER TABLE "career_players" ADD CONSTRAINT "career_players_renewal_pair_check" CHECK (("career_players"."renewal_salary" IS NULL) = ("career_players"."renewal_years" IS NULL));--> statement-breakpoint
ALTER TABLE "career_players" ADD CONSTRAINT "career_players_renewal_refusal_check" CHECK ("career_players"."renewal_refusal" IN ('warm', 'cold'));