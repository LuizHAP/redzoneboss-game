CREATE TABLE IF NOT EXISTS "game_invites" (
	"email" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_invites_email_lowercase" CHECK ("game_invites"."email" = lower("game_invites"."email"))
);
--> statement-breakpoint
ALTER TABLE "game_invites" ENABLE ROW LEVEL SECURITY;