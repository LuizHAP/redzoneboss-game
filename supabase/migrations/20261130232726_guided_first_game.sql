ALTER TABLE "users" ADD COLUMN "guided_game" text DEFAULT 'due' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_guided_game_check" CHECK ("users"."guided_game" IN ('due', 'replay', 'done'));--> statement-breakpoint
-- Accounts made before the guided first game have played already; they can still ask for it in Help.
UPDATE "users" SET "guided_game" = 'done';
