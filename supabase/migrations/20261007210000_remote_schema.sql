-- The real project's public schema, from a read-only dump taken on 2026-10-07. The real project
-- already has every object here, so this migration changes nothing there; anywhere else it brings
-- what the real project had before this repository's migrations. Every statement is guarded or
-- idempotent for that reason.
--
-- The types and most functions belong to an older design whose tables (leagues, trades, draft
-- picks) no longer exist. They are kept as the real project has them.

SET check_function_bodies = false;

DO $$
BEGIN
  IF to_regtype('public.conference_type') IS NULL THEN
    CREATE TYPE "public"."conference_type" AS ENUM ('AFC', 'NFC');
  END IF;
  IF to_regtype('public.division_type') IS NULL THEN
    CREATE TYPE "public"."division_type" AS ENUM ('North', 'South', 'East', 'West');
  END IF;
  IF to_regtype('public.game_status') IS NULL THEN
    CREATE TYPE "public"."game_status" AS ENUM ('scheduled', 'in_progress', 'completed', 'postponed');
  END IF;
  IF to_regtype('public.player_position') IS NULL THEN
    CREATE TYPE "public"."player_position" AS ENUM (
      'QB', 'RB', 'WR', 'TE', 'OT', 'OG', 'C', 'DE', 'DT', 'OLB', 'ILB', 'CB', 'S', 'K', 'P'
    );
  END IF;
  IF to_regtype('public.trade_status') IS NULL THEN
    CREATE TYPE "public"."trade_status" AS ENUM ('pending', 'accepted', 'rejected', 'cancelled');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION "public"."auto_add_league_owner"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  INSERT INTO league_members (league_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (league_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."auto_generate_league_invite_code"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  IF NEW.invite_code IS NULL AND NEW.is_public = FALSE THEN
    NEW.invite_code := generate_invite_code();
    -- Ensure uniqueness
    WHILE EXISTS (SELECT 1 FROM leagues WHERE invite_code = NEW.invite_code AND id != NEW.id) LOOP
      NEW.invite_code := generate_invite_code();
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."execute_trade"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  -- Only execute when trade is accepted
  IF NEW.status = 'accepted' AND OLD.status = 'pending' THEN
    -- Transfer players
    UPDATE players
    SET team_id = tp.to_team_id
    FROM trade_players tp
    WHERE players.id = tp.player_id AND tp.trade_id = NEW.id;

    -- Transfer draft picks
    UPDATE draft_picks
    SET team_id = tdp.to_team_id
    FROM trade_draft_picks tdp
    WHERE draft_picks.id = tdp.draft_pick_id AND tdp.trade_id = NEW.id;

    -- Set responded_at timestamp
    NEW.responded_at := NOW();
  END IF;

  -- Set responded_at for rejected/cancelled trades too
  IF NEW.status IN ('rejected', 'cancelled') AND OLD.status = 'pending' THEN
    NEW.responded_at := NOW();
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."expire_old_trades"() RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  UPDATE trade_proposals
  SET status = 'cancelled', response_message = 'Trade expired'
  WHERE status = 'pending' AND expires_at < NOW();
END;
$$;

CREATE OR REPLACE FUNCTION "public"."generate_invite_code"() RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- Excluding confusing chars
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."get_division_standings"("p_league_id" "uuid", "p_conference" "public"."conference_type", "p_division" "public"."division_type") RETURNS TABLE("team_id" "uuid", "team_name" "text", "abbreviation" "text", "wins" integer, "losses" integer, "ties" integer, "win_percentage" numeric, "point_differential" integer, "division_rank" bigint)
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  RETURN QUERY
  SELECT
    t.id AS team_id,
    t.name AS team_name,
    t.abbreviation,
    t.wins,
    t.losses,
    t.ties,
    CASE
      WHEN (t.wins + t.losses + t.ties) > 0
      THEN ROUND(t.wins::DECIMAL / (t.wins + t.losses + t.ties), 3)
      ELSE 0::DECIMAL
    END AS win_percentage,
    (t.points_for - t.points_against) AS point_differential,
    RANK() OVER (
      ORDER BY t.wins DESC, t.losses ASC, (t.points_for - t.points_against) DESC
    ) AS division_rank
  FROM teams t
  WHERE t.league_id = p_league_id
    AND t.conference = p_conference
    AND t.division = p_division
  ORDER BY division_rank;
END;
$$;

COMMENT ON FUNCTION "public"."get_division_standings"("p_league_id" "uuid", "p_conference" "public"."conference_type", "p_division" "public"."division_type") IS 'Get standings for a specific division';

CREATE OR REPLACE FUNCTION "public"."get_team_roster"("p_team_id" "uuid") RETURNS TABLE("id" "uuid", "first_name" "text", "last_name" "text", "full_name" "text", "position" "public"."player_position", "jersey_number" integer, "age" integer, "height" integer, "weight" integer, "overall_rating" integer, "salary" integer, "contract_years" integer, "is_injured" boolean, "injury_description" "text")
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.first_name,
    p.last_name,
    p.first_name || ' ' || p.last_name AS full_name,
    p.position,
    p.jersey_number,
    p.age,
    p.height,
    p.weight,
    p.overall_rating,
    p.salary,
    p.contract_years,
    p.is_injured,
    p.injury_description
  FROM players p
  WHERE p.team_id = p_team_id
  ORDER BY
    CASE p.position
      WHEN 'QB' THEN 1
      WHEN 'RB' THEN 2
      WHEN 'WR' THEN 3
      WHEN 'TE' THEN 4
      WHEN 'OT' THEN 5
      WHEN 'OG' THEN 6
      WHEN 'C' THEN 7
      WHEN 'DE' THEN 8
      WHEN 'DT' THEN 9
      WHEN 'OLB' THEN 10
      WHEN 'ILB' THEN 11
      WHEN 'CB' THEN 12
      WHEN 'S' THEN 13
      WHEN 'K' THEN 14
      WHEN 'P' THEN 15
    END,
    p.overall_rating DESC;
END;
$$;

COMMENT ON FUNCTION "public"."get_team_roster"("p_team_id" "uuid") IS 'Get all players on a team ordered by position and rating';

CREATE OR REPLACE FUNCTION "public"."get_team_salary_info"("p_team_id" "uuid") RETURNS TABLE("total_salary" bigint, "roster_size" bigint, "salary_cap" integer, "cap_space" integer, "cap_percentage" numeric)
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_league_id UUID;
  v_salary_cap INTEGER;
BEGIN
  -- Get the team's league and salary cap
  SELECT t.league_id INTO v_league_id FROM teams t WHERE t.id = p_team_id;

  IF v_league_id IS NOT NULL THEN
    SELECT l.salary_cap_amount INTO v_salary_cap FROM leagues l WHERE l.id = v_league_id;
  ELSE
    v_salary_cap := 224800000; -- Default NFL cap
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(SUM(p.salary), 0)::BIGINT AS total_salary,
    COUNT(p.id)::BIGINT AS roster_size,
    v_salary_cap AS salary_cap,
    (v_salary_cap - COALESCE(SUM(p.salary), 0))::INTEGER AS cap_space,
    ROUND((COALESCE(SUM(p.salary), 0)::DECIMAL / v_salary_cap) * 100, 2) AS cap_percentage
  FROM players p
  WHERE p.team_id = p_team_id;
END;
$$;

COMMENT ON FUNCTION "public"."get_team_salary_info"("p_team_id" "uuid") IS 'Get salary cap information for a team';

CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  INSERT INTO public.users (id, email, username)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."update_team_standings"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  -- Only update when game completes
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    -- Update home team
    IF NEW.home_score > NEW.away_score THEN
      UPDATE teams SET wins = wins + 1, points_for = points_for + NEW.home_score, points_against = points_against + NEW.away_score
      WHERE id = NEW.home_team_id;
      UPDATE teams SET losses = losses + 1, points_for = points_for + NEW.away_score, points_against = points_against + NEW.home_score
      WHERE id = NEW.away_team_id;
    ELSIF NEW.away_score > NEW.home_score THEN
      UPDATE teams SET losses = losses + 1, points_for = points_for + NEW.home_score, points_against = points_against + NEW.away_score
      WHERE id = NEW.home_team_id;
      UPDATE teams SET wins = wins + 1, points_for = points_for + NEW.away_score, points_against = points_against + NEW.home_score
      WHERE id = NEW.away_team_id;
    ELSE
      -- Tie
      UPDATE teams SET ties = ties + 1, points_for = points_for + NEW.home_score, points_against = points_against + NEW.away_score
      WHERE id = NEW.home_team_id;
      UPDATE teams SET ties = ties + 1, points_for = points_for + NEW.away_score, points_against = points_against + NEW.home_score
      WHERE id = NEW.away_team_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."update_user_preferences_timestamp"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."validate_trade"("p_trade_id" "uuid") RETURNS TABLE("is_valid" boolean, "error_message" "text")
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_trade trade_proposals;
  v_league leagues;
  v_sender_salary BIGINT;
  v_receiver_salary BIGINT;
  v_sender_incoming_salary BIGINT;
  v_sender_outgoing_salary BIGINT;
  v_receiver_incoming_salary BIGINT;
  v_receiver_outgoing_salary BIGINT;
BEGIN
  -- Get trade info
  SELECT * INTO v_trade FROM trade_proposals WHERE id = p_trade_id;

  IF v_trade IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Trade not found'::TEXT;
    RETURN;
  END IF;

  IF v_trade.status != 'pending' THEN
    RETURN QUERY SELECT FALSE, 'Trade is not pending'::TEXT;
    RETURN;
  END IF;

  -- Get league settings
  SELECT * INTO v_league FROM leagues WHERE id = v_trade.league_id;

  -- Check trade deadline
  IF v_league.current_week > v_league.trade_deadline_week THEN
    RETURN QUERY SELECT FALSE, 'Trade deadline has passed'::TEXT;
    RETURN;
  END IF;

  -- Check if salary cap is enabled and validate
  IF v_league.salary_cap_enabled THEN
    -- Get current salaries
    SELECT COALESCE(SUM(salary), 0) INTO v_sender_salary
    FROM players WHERE team_id = v_trade.sender_team_id;

    SELECT COALESCE(SUM(salary), 0) INTO v_receiver_salary
    FROM players WHERE team_id = v_trade.receiver_team_id;

    -- Get trade salaries
    SELECT COALESCE(SUM(p.salary), 0) INTO v_sender_outgoing_salary
    FROM trade_players tp
    JOIN players p ON tp.player_id = p.id
    WHERE tp.trade_id = p_trade_id AND tp.from_team_id = v_trade.sender_team_id;

    SELECT COALESCE(SUM(p.salary), 0) INTO v_sender_incoming_salary
    FROM trade_players tp
    JOIN players p ON tp.player_id = p.id
    WHERE tp.trade_id = p_trade_id AND tp.from_team_id = v_trade.receiver_team_id;

    v_receiver_outgoing_salary := v_sender_incoming_salary;
    v_receiver_incoming_salary := v_sender_outgoing_salary;

    -- Check if teams stay under cap
    IF (v_sender_salary - v_sender_outgoing_salary + v_sender_incoming_salary) > v_league.salary_cap_amount THEN
      RETURN QUERY SELECT FALSE, 'Trade would put sender team over salary cap'::TEXT;
      RETURN;
    END IF;

    IF (v_receiver_salary - v_receiver_outgoing_salary + v_receiver_incoming_salary) > v_league.salary_cap_amount THEN
      RETURN QUERY SELECT FALSE, 'Trade would put receiver team over salary cap'::TEXT;
      RETURN;
    END IF;
  END IF;

  RETURN QUERY SELECT TRUE, NULL::TEXT;
END;
$$;

COMMENT ON FUNCTION "public"."validate_trade"("p_trade_id" "uuid") IS 'Validate a trade proposal against league rules';

RESET check_function_bodies;

CREATE TABLE IF NOT EXISTS "public"."newsletter_signups" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "email" "text" NOT NULL,
    "name" "text" NOT NULL,
    "language" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "ip_address" "text",
    "user_agent" "text",
    "source" "text" DEFAULT 'website'::"text",
    CONSTRAINT "newsletter_signups_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "newsletter_signups_email_key" UNIQUE ("email"),
    CONSTRAINT "newsletter_signups_language_check" CHECK (("language" = ANY (ARRAY['pt-BR'::"text", 'en-US'::"text"])))
);

CREATE OR REPLACE VIEW "public"."newsletter_signups_analytics" AS
 SELECT "date"("created_at") AS "signup_date",
    "language",
    "count"(*) AS "total_signups",
    "count"(DISTINCT "email") AS "unique_emails"
   FROM "public"."newsletter_signups"
  GROUP BY ("date"("created_at")), "language"
  ORDER BY ("date"("created_at")) DESC;

CREATE INDEX IF NOT EXISTS "idx_newsletter_signups_created_at" ON "public"."newsletter_signups" USING "btree" ("created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_newsletter_signups_email" ON "public"."newsletter_signups" USING "btree" ("email");

CREATE OR REPLACE TRIGGER "update_newsletter_signups_updated_at" BEFORE UPDATE ON "public"."newsletter_signups" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();

ALTER TABLE "public"."newsletter_signups" ENABLE ROW LEVEL SECURITY;

-- users exists by now: the initial schema migration created it, or took over the real project's.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.users'::regclass AND conname = 'username_format') THEN
    ALTER TABLE "public"."users" ADD CONSTRAINT "username_format" CHECK (("username" ~ '^[a-zA-Z0-9_]+$'::"text"));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.users'::regclass AND conname = 'username_length') THEN
    ALTER TABLE "public"."users" ADD CONSTRAINT "username_length" CHECK ((("char_length"("username") >= 3) AND ("char_length"("username") <= 20)));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.users'::regclass AND conname = 'users_email_key') THEN
    ALTER TABLE "public"."users" ADD CONSTRAINT "users_email_key" UNIQUE ("email");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.users'::regclass AND conname = 'users_username_key') THEN
    ALTER TABLE "public"."users" ADD CONSTRAINT "users_username_key" UNIQUE ("username");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.users'::regclass AND conname = 'users_id_fkey') THEN
    ALTER TABLE "public"."users" ADD CONSTRAINT "users_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;
  END IF;
END $$;

COMMENT ON TABLE "public"."users" IS 'User profiles with proper RLS policies for secure access';

CREATE INDEX IF NOT EXISTS "idx_users_email" ON "public"."users" USING "btree" ("email");
CREATE INDEX IF NOT EXISTS "idx_users_favorite_team" ON "public"."users" USING "btree" ("favorite_team_id");
CREATE INDEX IF NOT EXISTS "idx_users_username" ON "public"."users" USING "btree" ("username");

CREATE OR REPLACE TRIGGER "trigger_users_updated_at" BEFORE UPDATE ON "public"."users" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();

ALTER TABLE "public"."users" ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'newsletter_signups' AND policyname = 'Allow anon to insert newsletter signups') THEN
    CREATE POLICY "Allow anon to insert newsletter signups" ON "public"."newsletter_signups" FOR INSERT TO "anon" WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'newsletter_signups' AND policyname = 'Allow authenticated users to read newsletter signups') THEN
    CREATE POLICY "Allow authenticated users to read newsletter signups" ON "public"."newsletter_signups" FOR SELECT TO "authenticated" USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'newsletter_signups' AND policyname = 'Allow service role to insert newsletter signups') THEN
    CREATE POLICY "Allow service role to insert newsletter signups" ON "public"."newsletter_signups" FOR INSERT TO "service_role" WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'users_delete_own') THEN
    CREATE POLICY "users_delete_own" ON "public"."users" FOR DELETE USING (("auth"."uid"() = "id"));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'users_insert_own') THEN
    CREATE POLICY "users_insert_own" ON "public"."users" FOR INSERT WITH CHECK (("auth"."uid"() = "id"));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'users_insert_service_role') THEN
    CREATE POLICY "users_insert_service_role" ON "public"."users" FOR INSERT WITH CHECK (("auth"."role"() = 'service_role'::"text"));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'users_select_own') THEN
    CREATE POLICY "users_select_own" ON "public"."users" FOR SELECT USING (("auth"."uid"() = "id"));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'users_select_public') THEN
    CREATE POLICY "users_select_public" ON "public"."users" FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'users' AND policyname = 'users_update_own') THEN
    CREATE POLICY "users_update_own" ON "public"."users" FOR UPDATE USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));
  END IF;
END $$;
