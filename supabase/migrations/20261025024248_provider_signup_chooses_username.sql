-- An account a sign-in provider (Google, Apple, Discord) creates gets a username made from its
-- email, like any other, but its owner is asked to choose one once (username_chosen false).
CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER SET "search_path" = ''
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

  INSERT INTO public.users (id, email, username, username_chosen)
  VALUES (
    NEW.id,
    NEW.email,
    candidate,
    COALESCE(NEW.raw_app_meta_data->>'provider', 'email') = 'email'
  );
  RETURN NEW;
END;
$$;
