CREATE TABLE IF NOT EXISTS "partner_prospects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"handle" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"followers" integer,
	"followers_verified" boolean DEFAULT false NOT NULL,
	"engagement" text,
	"last_post_on" date,
	"why" text,
	"score" smallint NOT NULL,
	"band" text NOT NULL,
	"ref" text,
	"review" boolean DEFAULT false NOT NULL,
	"notes" text,
	"dm" text,
	"follow_up" text,
	"round" date,
	"source" text NOT NULL,
	"added_by" uuid,
	"status" text DEFAULT 'new' NOT NULL,
	"status_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "partner_prospects_handle_unique" UNIQUE("handle"),
	CONSTRAINT "partner_prospects_ref_unique" UNIQUE("ref"),
	CONSTRAINT "partner_prospects_handle_format" CHECK ("partner_prospects"."handle" ~ '^[a-z0-9_]{1,15}$'),
	CONSTRAINT "partner_prospects_ref_format" CHECK ("partner_prospects"."ref" ~ '^[a-z0-9-]{2,40}$'),
	CONSTRAINT "partner_prospects_score_range" CHECK ("partner_prospects"."score" between 1 and 5),
	CONSTRAINT "partner_prospects_kind_check" CHECK ("partner_prospects"."kind" IN ('fan_page', 'podcast', 'fantasy', 'creator', 'video')),
	CONSTRAINT "partner_prospects_band_check" CHECK ("partner_prospects"."band" IN ('0-1k', '1k-10k', '10k-50k', '50k+')),
	CONSTRAINT "partner_prospects_status_check" CHECK ("partner_prospects"."status" IN ('new', 'dm_sent', 'follow_up', 'replied', 'accepted', 'declined', 'stalled')),
	CONSTRAINT "partner_prospects_source_check" CHECK ("partner_prospects"."source" IN ('paste', 'bot'))
);
--> statement-breakpoint
ALTER TABLE "partner_prospects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "partner_prospect_status_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"prospect_id" uuid NOT NULL,
	"status" text NOT NULL,
	"changed_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "partner_prospect_status_changes_status_check" CHECK ("partner_prospect_status_changes"."status" IN ('new', 'dm_sent', 'follow_up', 'replied', 'accepted', 'declined', 'stalled'))
);
--> statement-breakpoint
ALTER TABLE "partner_prospect_status_changes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "partner_prospects" ADD CONSTRAINT "partner_prospects_added_by_users_id_fk" FOREIGN KEY ("added_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "partner_prospect_status_changes" ADD CONSTRAINT "partner_prospect_status_changes_prospect_id_partner_prospects_id_fk" FOREIGN KEY ("prospect_id") REFERENCES "public"."partner_prospects"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "partner_prospect_status_changes" ADD CONSTRAINT "partner_prospect_status_changes_changed_by_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "partner_prospect_status_changes_prospect_idx" ON "partner_prospect_status_changes" USING btree ("prospect_id","created_at");