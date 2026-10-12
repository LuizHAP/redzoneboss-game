CREATE TABLE IF NOT EXISTS "partner_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"profile_url" text NOT NULL,
	"platform" text NOT NULL,
	"audience" text NOT NULL,
	"message" text,
	"consented_at" timestamp with time zone NOT NULL,
	"source" text DEFAULT 'website' NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "partner_applications_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "partner_applications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "partner_applications_anon_insert" ON "partner_applications" AS PERMISSIVE FOR INSERT TO "anon" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "partner_applications_service_insert" ON "partner_applications" AS PERMISSIVE FOR INSERT TO "service_role" WITH CHECK (true);