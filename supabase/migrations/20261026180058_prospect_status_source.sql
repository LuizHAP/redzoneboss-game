ALTER TABLE "partner_prospect_status_changes" ADD COLUMN "source" text DEFAULT 'admin' NOT NULL;--> statement-breakpoint
ALTER TABLE "partner_prospect_status_changes" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "partner_prospect_status_changes" ADD CONSTRAINT "partner_prospect_status_changes_source_check" CHECK ("partner_prospect_status_changes"."source" IN ('admin', 'bot'));--> statement-breakpoint
ALTER TABLE "partner_prospect_status_changes" ADD CONSTRAINT "partner_prospect_status_changes_note_length" CHECK (char_length("partner_prospect_status_changes"."note") <= 500);--> statement-breakpoint
-- The bot set the first status of each prospect its rounds brought. A later change with no author
-- is an admin's whose account was deleted, so only that first "new" goes to the bot.
UPDATE "partner_prospect_status_changes" AS c SET "source" = 'bot' FROM "partner_prospects" AS p WHERE p."id" = c."prospect_id" AND p."source" = 'bot' AND c."changed_by" IS NULL AND c."status" = 'new' AND c."created_at" = (SELECT min(f."created_at") FROM "partner_prospect_status_changes" AS f WHERE f."prospect_id" = c."prospect_id");
