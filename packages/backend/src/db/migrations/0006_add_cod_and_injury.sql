-- Migration: Add COD (Change of Direction) and INJ (Injury) attributes
-- Date: 2026-01-18

-- Add change_of_direction column
ALTER TABLE player_attributes ADD COLUMN change_of_direction INTEGER NOT NULL DEFAULT 50;

-- Add injury column
ALTER TABLE player_attributes ADD COLUMN injury INTEGER NOT NULL DEFAULT 50;
