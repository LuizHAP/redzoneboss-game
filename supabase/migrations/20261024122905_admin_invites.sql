CREATE TABLE IF NOT EXISTS "admins" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admins" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "welcome_emails" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invite_email" text NOT NULL,
	"sent_by" uuid,
	"provider_id" text,
	"status" text DEFAULT 'sending' NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "welcome_emails_provider_id_unique" UNIQUE("provider_id"),
	CONSTRAINT "welcome_emails_status_check" CHECK ("welcome_emails"."status" IN ('sending', 'sent', 'delayed', 'delivered', 'bounced', 'complained', 'failed'))
);
--> statement-breakpoint
ALTER TABLE "welcome_emails" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "game_invites" ADD COLUMN "invited_by" uuid;--> statement-breakpoint
ALTER TABLE "game_invites" ADD COLUMN "revoked_at" timestamp with time zone;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "admins" ADD CONSTRAINT "admins_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "welcome_emails" ADD CONSTRAINT "welcome_emails_invite_email_game_invites_email_fk" FOREIGN KEY ("invite_email") REFERENCES "public"."game_invites"("email") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "welcome_emails" ADD CONSTRAINT "welcome_emails_sent_by_users_id_fk" FOREIGN KEY ("sent_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "welcome_emails_invite_idx" ON "welcome_emails" USING btree ("invite_email","created_at" DESC NULLS LAST);--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "game_invites" ADD CONSTRAINT "game_invites_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
