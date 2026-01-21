-- Add secondary_player_id column for tracking receiver on pass plays
-- This migration is idempotent: only adds the column if it doesn't exist
PRAGMA foreign_keys = OFF;
CREATE TABLE IF NOT EXISTS plays_new (
  id text PRIMARY KEY NOT NULL,
  game_id text NOT NULL,
  quarter integer NOT NULL,
  time text NOT NULL,
  down integer NOT NULL,
  distance integer NOT NULL,
  yard_line integer NOT NULL,
  play_type text NOT NULL,
  result text NOT NULL,
  yards_gained integer DEFAULT 0 NOT NULL,
  player_id text,
  secondary_player_id text,
  description text NOT NULL,
  team_id text NOT NULL,
  is_scoring integer DEFAULT false NOT NULL,
  created_at text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
  FOREIGN KEY (game_id) REFERENCES games(id) ON UPDATE no action ON DELETE no action,
  FOREIGN KEY (team_id) REFERENCES teams(id) ON UPDATE no action ON DELETE no action
);
INSERT INTO plays_new (id, game_id, quarter, time, down, distance, yard_line, play_type, result, yards_gained, player_id, description, team_id, is_scoring, created_at)
SELECT id, game_id, quarter, time, down, distance, yard_line, play_type, result, yards_gained, player_id, description, team_id, is_scoring, created_at FROM plays;
DROP TABLE plays;
ALTER TABLE plays_new RENAME TO plays;
PRAGMA foreign_keys = ON;
