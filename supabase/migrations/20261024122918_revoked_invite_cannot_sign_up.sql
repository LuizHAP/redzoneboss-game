-- A revoked invite counts as no invite: its email cannot sign up while the game is closed.
CREATE OR REPLACE FUNCTION "public"."require_game_invite"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER SET "search_path" = ''
    AS $$
BEGIN
  IF session_user = 'supabase_auth_admin'
     AND NOT EXISTS (SELECT 1 FROM public.feature_flags WHERE key = 'game' AND enabled)
     AND NOT EXISTS (
       SELECT 1 FROM public.game_invites WHERE email = lower(NEW.email) AND revoked_at IS NULL
     ) THEN
    RAISE EXCEPTION 'This email has no invite to the game yet';
  END IF;
  RETURN NEW;
END;
$$;
