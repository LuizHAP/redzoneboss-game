-- While the game is closed to the public, only an invited email gets an account. Supabase Auth
-- signs people up (and the dashboard's Add user creates them) connected as supabase_auth_admin;
-- an insert by the database owner, in the SQL Editor or a test, is not a sign-up.
CREATE OR REPLACE FUNCTION "public"."require_game_invite"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER SET "search_path" = ''
    AS $$
BEGIN
  IF session_user = 'supabase_auth_admin'
     AND NOT EXISTS (SELECT 1 FROM public.feature_flags WHERE key = 'game' AND enabled)
     AND NOT EXISTS (SELECT 1 FROM public.game_invites WHERE email = lower(NEW.email)) THEN
    RAISE EXCEPTION 'This email has no invite to the game yet';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "require_game_invite" ON "auth"."users";
--> statement-breakpoint
CREATE TRIGGER "require_game_invite" BEFORE INSERT ON "auth"."users"
  FOR EACH ROW EXECUTE FUNCTION "public"."require_game_invite"();
