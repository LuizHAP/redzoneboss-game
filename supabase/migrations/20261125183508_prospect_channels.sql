CREATE TABLE "partner_prospect_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"prospect_id" uuid NOT NULL,
	"channel" text NOT NULL,
	"message" text,
	"contacted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"marked_by" uuid,
	CONSTRAINT "partner_prospect_contacts_channel_check" CHECK ("partner_prospect_contacts"."channel" IN ('x', 'discord', 'reddit', 'forum', 'steam', 'podcast', 'youtube', 'instagram', 'tiktok', 'site', 'other')),
	CONSTRAINT "partner_prospect_contacts_message_length" CHECK (char_length("partner_prospect_contacts"."message") <= 4000)
);
--> statement-breakpoint
ALTER TABLE "partner_prospect_contacts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "partner_prospects" DROP CONSTRAINT "partner_prospects_handle_format";--> statement-breakpoint
ALTER TABLE "partner_prospects" DROP CONSTRAINT "partner_prospects_kind_check";--> statement-breakpoint
ALTER TABLE "partner_prospects" DROP CONSTRAINT "partner_prospects_band_check";--> statement-breakpoint
ALTER TABLE "partner_prospects" DROP CONSTRAINT "partner_prospects_status_check";--> statement-breakpoint
ALTER TABLE "partner_prospect_status_changes" DROP CONSTRAINT "partner_prospect_status_changes_status_check";--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD COLUMN "channel" text DEFAULT 'x' NOT NULL;--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD COLUMN "url" text;--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD COLUMN "url_key" text;--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD COLUMN "language" text;--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD COLUMN "source_url" text;--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD COLUMN "last_contact_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "partner_prospect_contacts" ADD CONSTRAINT "partner_prospect_contacts_prospect_id_partner_prospects_id_fk" FOREIGN KEY ("prospect_id") REFERENCES "public"."partner_prospects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_prospect_contacts" ADD CONSTRAINT "partner_prospect_contacts_marked_by_users_id_fk" FOREIGN KEY ("marked_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "partner_prospect_contacts_prospect_idx" ON "partner_prospect_contacts" USING btree ("prospect_id","contacted_at");--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD CONSTRAINT "partner_prospects_url_key_unique" UNIQUE("url_key");--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD CONSTRAINT "partner_prospects_channel_check" CHECK ("partner_prospects"."channel" IN ('x', 'discord', 'reddit', 'forum', 'steam', 'podcast', 'youtube', 'instagram', 'tiktok', 'site', 'other'));--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD CONSTRAINT "partner_prospects_language_check" CHECK ("partner_prospects"."language" is null or "partner_prospects"."language" in ('pt', 'en', 'other'));--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD CONSTRAINT "partner_prospects_handle_format" CHECK (("partner_prospects"."channel" = 'x' and "partner_prospects"."handle" ~ '^[a-z0-9_]{1,15}$')
        or ("partner_prospects"."channel" <> 'x' and "partner_prospects"."handle" ~ '^[a-z0-9_-]{1,60}$'));--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD CONSTRAINT "partner_prospects_kind_check" CHECK ("partner_prospects"."kind" IN ('fan_page', 'podcast', 'fantasy', 'creator', 'video', 'player', 'community', 'media'));--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD CONSTRAINT "partner_prospects_band_check" CHECK ("partner_prospects"."band" IN ('0-1k', '1k-10k', '10k-50k', '50k+', 'unknown'));--> statement-breakpoint
ALTER TABLE "partner_prospects" ADD CONSTRAINT "partner_prospects_status_check" CHECK ("partner_prospects"."status" IN ('new', 'dm_sent', 'follow_up', 'replied', 'accepted', 'declined', 'stalled', 'qualified', 'approved', 'contacted', 'do_not_contact'));--> statement-breakpoint
ALTER TABLE "partner_prospect_status_changes" ADD CONSTRAINT "partner_prospect_status_changes_status_check" CHECK ("partner_prospect_status_changes"."status" IN ('new', 'dm_sent', 'follow_up', 'replied', 'accepted', 'declined', 'stalled', 'qualified', 'approved', 'contacted', 'do_not_contact'));