-- The site records which campaign brought each sign-up; source keeps holding the partner or the
-- UTM source.
ALTER TABLE "public"."newsletter_signups" ADD COLUMN IF NOT EXISTS "utm_medium" text;
--> statement-breakpoint
ALTER TABLE "public"."newsletter_signups" ADD COLUMN IF NOT EXISTS "utm_campaign" text;
--> statement-breakpoint
ALTER TABLE "public"."newsletter_signups" ADD COLUMN IF NOT EXISTS "utm_content" text;
