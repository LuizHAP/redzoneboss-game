-- Add possessions column to team_game_stats table
ALTER TABLE `team_game_stats` ADD COLUMN `possessions` integer DEFAULT 0 NOT NULL;
