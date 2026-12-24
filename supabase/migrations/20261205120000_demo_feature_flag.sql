-- The demo page at /demo opens only while its flag is on. It starts off, here and in the real project.
INSERT INTO "public"."feature_flags" ("key", "enabled") VALUES ('demo', false)
ON CONFLICT ("key") DO NOTHING;
