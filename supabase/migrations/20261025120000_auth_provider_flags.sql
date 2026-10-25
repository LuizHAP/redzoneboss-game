-- Each sign-in provider's button shows on the game's login and sign-up only while its flag is on.
-- They start off, here and in the real project, until the provider is set up in Supabase.
INSERT INTO "public"."feature_flags" ("key", "enabled") VALUES
  ('auth_google', false),
  ('auth_apple', false),
  ('auth_discord', false)
ON CONFLICT ("key") DO NOTHING;
