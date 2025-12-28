-- Migration: Add roster management fields to players table
-- This migration adds fields needed for roster management:
-- - status: player's roster status (active, inactive, injured_reserve, practice_squad, free_agent, suspended)
-- - is_starter: whether the player is a starter at their position
-- - depth_chart_position: player's position on the depth chart (1 = starter, 2 = backup, etc.)

-- Add status column with default 'active'
ALTER TABLE players ADD COLUMN status TEXT NOT NULL DEFAULT 'active';

-- Add is_starter column with default false (0 in SQLite)
ALTER TABLE players ADD COLUMN is_starter INTEGER NOT NULL DEFAULT 0;

-- Add depth_chart_position column with default 1
ALTER TABLE players ADD COLUMN depth_chart_position INTEGER DEFAULT 1;

-- Update status to 'active' for all existing players that have a team
UPDATE players SET status = 'active' WHERE team_id IS NOT NULL;

-- Update status to 'free_agent' for players without a team
UPDATE players SET status = 'free_agent' WHERE team_id IS NULL;
