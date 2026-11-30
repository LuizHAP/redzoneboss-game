CREATE TABLE "idea_votes" (
	"idea_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "idea_votes_idea_id_user_id_pk" PRIMARY KEY("idea_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "idea_votes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ideas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"show_username" boolean DEFAULT false NOT NULL,
	"moderation" text DEFAULT 'pending' NOT NULL,
	"status" text DEFAULT 'voting' NOT NULL,
	"decline_reason" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ideas_title_check" CHECK ("ideas"."title" = btrim("ideas"."title") AND char_length("ideas"."title") BETWEEN 3 AND 80),
	CONSTRAINT "ideas_description_check" CHECK ("ideas"."description" = btrim("ideas"."description") AND char_length("ideas"."description") BETWEEN 10 AND 500),
	CONSTRAINT "ideas_moderation_check" CHECK ("ideas"."moderation" IN ('pending', 'approved', 'declined')),
	CONSTRAINT "ideas_status_check" CHECK ("ideas"."status" IN ('voting', 'planned', 'in_progress', 'done')),
	CONSTRAINT "ideas_decline_reason_check" CHECK (("ideas"."moderation" = 'declined') = ("ideas"."decline_reason" IS NOT NULL) AND ("ideas"."decline_reason" IS NULL OR char_length("ideas"."decline_reason") BETWEEN 1 AND 200)),
	CONSTRAINT "ideas_review_check" CHECK (("ideas"."moderation" = 'pending') = ("ideas"."reviewed_by" IS NULL AND "ideas"."reviewed_at" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "ideas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "idea_votes" ADD CONSTRAINT "idea_votes_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "idea_votes" ADD CONSTRAINT "idea_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ideas" ADD CONSTRAINT "ideas_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ideas" ADD CONSTRAINT "ideas_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idea_votes_user_id_idx" ON "idea_votes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ideas_moderation_created_idx" ON "ideas" USING btree ("moderation","created_at","id");--> statement-breakpoint
CREATE INDEX "ideas_user_created_idx" ON "ideas" USING btree ("user_id","created_at");