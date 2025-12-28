-- Migration: Add game_settings table
-- This migration creates a table to store application-wide game settings
-- including the selected franchise. Uses a singleton pattern with fixed 'default' ID.

-- Create game_settings table
CREATE TABLE IF NOT EXISTS game_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    selected_franchise_id TEXT REFERENCES teams(id),
    selected_franchise_data TEXT,
    local_storage_migrated INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Insert the default settings record
INSERT OR IGNORE INTO game_settings (id, local_storage_migrated, created_at, updated_at)
VALUES ('default', 0, datetime('now'), datetime('now'));
