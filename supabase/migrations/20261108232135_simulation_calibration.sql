CREATE TABLE IF NOT EXISTS "simulation_calibration" (
	"group_key" text PRIMARY KEY NOT NULL,
	"values" jsonb NOT NULL,
	"updated_at" text DEFAULT now()::text NOT NULL,
	CONSTRAINT "simulation_calibration_values_object_check" CHECK (jsonb_typeof("simulation_calibration"."values") = 'object')
);
--> statement-breakpoint
ALTER TABLE "simulation_calibration" ENABLE ROW LEVEL SECURITY;