-- Migration: Add onboarding tracking fields to user_settings table
-- This migration adds fields needed for tracking user onboarding progress:
-- - has_completed_tutorial: whether the user has completed the tutorial
-- - tutorial_progress: JSON string tracking which tutorial steps have been completed
-- - last_tutorial_step: the ID of the last tutorial step the user viewed

-- Add has_completed_tutorial column with default false (0 in SQLite)
ALTER TABLE user_settings ADD COLUMN has_completed_tutorial INTEGER NOT NULL DEFAULT 0;

-- Add tutorial_progress column for storing JSON string
ALTER TABLE user_settings ADD COLUMN tutorial_progress TEXT;

-- Add last_tutorial_step column for tracking progress
ALTER TABLE user_settings ADD COLUMN last_tutorial_step TEXT;
