ALTER TABLE "users" ADD COLUMN "signup_counted_at" timestamp with time zone;
--> statement-breakpoint
-- Accounts made before the analytics counted sign-ups are not counted again.
UPDATE "users" SET "signup_counted_at" = "created_at";
