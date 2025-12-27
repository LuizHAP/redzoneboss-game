-- Migration: 0001_initial_schema
-- Description: Initial database schema for Endzone Simulator
-- Created: 2024-01-01

-- Enable foreign keys
PRAGMA foreign_keys = ON;

-- Stadiums table
CREATE TABLE IF NOT EXISTS stadiums (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  surface_type TEXT NOT NULL CHECK (surface_type IN ('grass', 'turf')),
  roof_type TEXT NOT NULL CHECK (roof_type IN ('open', 'dome', 'retractable')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  abbreviation TEXT NOT NULL UNIQUE,
  conference TEXT NOT NULL CHECK (conference IN ('AFC', 'NFC')),
  division TEXT NOT NULL CHECK (division IN ('North', 'South', 'East', 'West')),
  logo_url TEXT,
  primary_color TEXT NOT NULL,
  secondary_color TEXT NOT NULL,
  stadium_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (stadium_id) REFERENCES stadiums(id)
);

-- Seasons table
CREATE TABLE IF NOT EXISTS seasons (
  id TEXT PRIMARY KEY,
  year INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'preseason', 'regular', 'playoffs', 'completed')),
  start_date TEXT,
  end_date TEXT,
  current_week INTEGER DEFAULT 0,
  total_weeks INTEGER NOT NULL DEFAULT 18,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Players table
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  position TEXT NOT NULL CHECK (position IN (
    'QB', 'RB', 'FB', 'WR', 'TE',
    'LT', 'LG', 'C', 'RG', 'RT',
    'DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB',
    'CB', 'FS', 'SS',
    'K', 'P', 'LS'
  )),
  team_id TEXT,
  number INTEGER NOT NULL,
  age INTEGER NOT NULL,
  height INTEGER NOT NULL,
  weight INTEGER NOT NULL,
  college TEXT NOT NULL,
  experience INTEGER NOT NULL DEFAULT 0,
  overall_rating INTEGER NOT NULL,
  salary REAL NOT NULL,
  contract_years INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- Team stats (season standings)
CREATE TABLE IF NOT EXISTS team_stats (
  team_id TEXT NOT NULL,
  season_id TEXT NOT NULL,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  ties INTEGER NOT NULL DEFAULT 0,
  points_for INTEGER NOT NULL DEFAULT 0,
  points_against INTEGER NOT NULL DEFAULT 0,
  division_rank INTEGER,
  conference_rank INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (team_id, season_id),
  FOREIGN KEY (team_id) REFERENCES teams(id),
  FOREIGN KEY (season_id) REFERENCES seasons(id)
);

-- Games table
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  home_team_id TEXT NOT NULL,
  away_team_id TEXT NOT NULL,
  stadium_id TEXT NOT NULL,
  season_id TEXT NOT NULL,
  scheduled_date TEXT NOT NULL,
  week INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'postponed')),
  home_score INTEGER NOT NULL DEFAULT 0,
  away_score INTEGER NOT NULL DEFAULT 0,
  quarter INTEGER NOT NULL DEFAULT 0,
  time_remaining TEXT DEFAULT '15:00',
  possession TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (home_team_id) REFERENCES teams(id),
  FOREIGN KEY (away_team_id) REFERENCES teams(id),
  FOREIGN KEY (stadium_id) REFERENCES stadiums(id),
  FOREIGN KEY (season_id) REFERENCES seasons(id),
  FOREIGN KEY (possession) REFERENCES teams(id)
);

-- Plays table
CREATE TABLE IF NOT EXISTS plays (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  quarter INTEGER NOT NULL,
  time TEXT NOT NULL,
  down INTEGER NOT NULL,
  distance INTEGER NOT NULL,
  yard_line INTEGER NOT NULL,
  play_type TEXT NOT NULL CHECK (play_type IN (
    'run', 'pass', 'punt', 'field_goal', 'kickoff',
    'extra_point', 'two_point_conversion', 'kneel', 'spike'
  )),
  result TEXT NOT NULL,
  yards_gained INTEGER NOT NULL DEFAULT 0,
  player_id TEXT,
  description TEXT NOT NULL,
  team_id TEXT NOT NULL,
  is_scoring INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (game_id) REFERENCES games(id),
  FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- Team game stats
CREATE TABLE IF NOT EXISTS team_game_stats (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  team_id TEXT NOT NULL,
  total_yards INTEGER NOT NULL DEFAULT 0,
  passing_yards INTEGER NOT NULL DEFAULT 0,
  rushing_yards INTEGER NOT NULL DEFAULT 0,
  turnovers INTEGER NOT NULL DEFAULT 0,
  time_of_possession TEXT DEFAULT '00:00',
  first_downs INTEGER NOT NULL DEFAULT 0,
  third_down_conversions INTEGER NOT NULL DEFAULT 0,
  third_down_attempts INTEGER NOT NULL DEFAULT 0,
  penalties INTEGER NOT NULL DEFAULT 0,
  penalty_yards INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (game_id) REFERENCES games(id),
  FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- Player stats (per season)
CREATE TABLE IF NOT EXISTS player_stats (
  player_id TEXT NOT NULL,
  season_id TEXT NOT NULL,
  games_played INTEGER NOT NULL DEFAULT 0,
  -- Passing
  passing_yards INTEGER DEFAULT 0,
  passing_touchdowns INTEGER DEFAULT 0,
  interceptions INTEGER DEFAULT 0,
  completions INTEGER DEFAULT 0,
  attempts INTEGER DEFAULT 0,
  -- Rushing
  rushing_yards INTEGER DEFAULT 0,
  rushing_touchdowns INTEGER DEFAULT 0,
  carries INTEGER DEFAULT 0,
  -- Receiving
  receiving_yards INTEGER DEFAULT 0,
  receiving_touchdowns INTEGER DEFAULT 0,
  receptions INTEGER DEFAULT 0,
  targets INTEGER DEFAULT 0,
  -- Defense
  tackles INTEGER DEFAULT 0,
  sacks INTEGER DEFAULT 0,
  forced_fumbles INTEGER DEFAULT 0,
  defensive_interceptions INTEGER DEFAULT 0,
  -- Kicking
  field_goals_made INTEGER DEFAULT 0,
  field_goals_attempted INTEGER DEFAULT 0,
  extra_points_made INTEGER DEFAULT 0,
  extra_points_attempted INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (player_id, season_id),
  FOREIGN KEY (player_id) REFERENCES players(id),
  FOREIGN KEY (season_id) REFERENCES seasons(id)
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  favorite_team_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT,
  FOREIGN KEY (favorite_team_id) REFERENCES teams(id)
);

-- User settings table
CREATE TABLE IF NOT EXISTS user_settings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  sound_enabled INTEGER NOT NULL DEFAULT 1,
  notifications_enabled INTEGER NOT NULL DEFAULT 1,
  auto_save_enabled INTEGER NOT NULL DEFAULT 1,
  difficulty_level TEXT NOT NULL DEFAULT 'pro' CHECK (difficulty_level IN ('rookie', 'pro', 'all_pro', 'all_madden')),
  game_speed TEXT NOT NULL DEFAULT 'normal' CHECK (game_speed IN ('slow', 'normal', 'fast')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Saved games table
CREATE TABLE IF NOT EXISTS saved_games (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  game_state TEXT NOT NULL,
  season_id TEXT,
  current_week INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_players_team_id ON players(team_id);
CREATE INDEX IF NOT EXISTS idx_players_position ON players(position);
CREATE INDEX IF NOT EXISTS idx_games_season_id ON games(season_id);
CREATE INDEX IF NOT EXISTS idx_games_home_team_id ON games(home_team_id);
CREATE INDEX IF NOT EXISTS idx_games_away_team_id ON games(away_team_id);
CREATE INDEX IF NOT EXISTS idx_games_week ON games(week);
CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
CREATE INDEX IF NOT EXISTS idx_plays_game_id ON plays(game_id);
CREATE INDEX IF NOT EXISTS idx_team_stats_season_id ON team_stats(season_id);
CREATE INDEX IF NOT EXISTS idx_player_stats_season_id ON player_stats(season_id);
CREATE INDEX IF NOT EXISTS idx_saved_games_user_id ON saved_games(user_id);
