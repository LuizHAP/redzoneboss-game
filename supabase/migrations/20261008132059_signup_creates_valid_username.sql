-- Sign-up runs this trigger inside Supabase's own insert into auth.users, so a username the users
-- table refuses (3 to 20 letters, digits or underscores, unique) used to fail the whole sign-up.
-- Same rules as packages/backend/src/services/usernameRules/usernameRules.ts.
CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  base TEXT;
  candidate TEXT;
BEGIN
  base := left(
    regexp_replace(
      COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
      '[^a-zA-Z0-9_]', '_', 'g'
    ),
    20
  );
  IF char_length(base) < 3 THEN
    base := 'user_' || base;
  END IF;

  candidate := base;
  WHILE EXISTS (SELECT 1 FROM public.users WHERE username = candidate) LOOP
    candidate := left(base, 13) || '_' || substr(md5(random()::text), 1, 6);
  END LOOP;

  INSERT INTO public.users (id, email, username)
  VALUES (NEW.id, NEW.email, candidate);
  RETURN NEW;
END;
$$;

-- The real project already has this trigger; no migration had it.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created' AND tgrelid = 'auth.users'::regclass
  ) THEN
    CREATE TRIGGER "on_auth_user_created" AFTER INSERT ON "auth"."users"
      FOR EACH ROW EXECUTE FUNCTION "public"."handle_new_user"();
  END IF;
END $$;
