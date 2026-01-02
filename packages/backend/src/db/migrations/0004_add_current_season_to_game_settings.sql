-- Migration: Add current_season_id to game_settings
-- This migration adds a field to track the currently active season
-- in the game_settings singleton table.

-- Add current_season_id column to game_settings
ALTER TABLE game_settings ADD COLUMN current_season_id TEXT REFERENCES seasons(id);
