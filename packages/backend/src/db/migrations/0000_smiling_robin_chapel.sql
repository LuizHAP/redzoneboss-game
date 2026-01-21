CREATE TABLE `stadiums` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`city` text NOT NULL,
	`state` text NOT NULL,
	`capacity` integer NOT NULL,
	`surface_type` text NOT NULL,
	`roof_type` text NOT NULL,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `teams` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`city` text NOT NULL,
	`abbreviation` text NOT NULL,
	`conference` text NOT NULL,
	`division` text NOT NULL,
	`logo_url` text,
	`primary_color` text NOT NULL,
	`secondary_color` text NOT NULL,
	`stadium_id` text NOT NULL,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	FOREIGN KEY (`stadium_id`) REFERENCES `stadiums`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `teams_abbreviation_unique` ON `teams` (`abbreviation`);--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`first_name` text NOT NULL,
	`last_name` text NOT NULL,
	`position` text NOT NULL,
	`team_id` text,
	`number` integer NOT NULL,
	`age` integer NOT NULL,
	`height` integer NOT NULL,
	`weight` integer NOT NULL,
	`college` text NOT NULL,
	`experience` integer DEFAULT 0 NOT NULL,
	`overall_rating` integer NOT NULL,
	`salary` real NOT NULL,
	`contract_years` integer NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`is_starter` integer DEFAULT false NOT NULL,
	`depth_chart_position` integer DEFAULT 1,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `player_attributes` (
	`player_id` text PRIMARY KEY NOT NULL,
	`speed` integer DEFAULT 50 NOT NULL,
	`strength` integer DEFAULT 50 NOT NULL,
	`agility` integer DEFAULT 50 NOT NULL,
	`stamina` integer DEFAULT 50 NOT NULL,
	`change_of_direction` integer DEFAULT 50 NOT NULL,
	`injury` integer DEFAULT 50 NOT NULL,
	`arm_strength` integer,
	`accuracy` integer,
	`vision` integer,
	`composure` integer,
	`scrambling` integer,
	`decision_making` integer,
	`power` integer,
	`elusiveness` integer,
	`catching` integer,
	`rb_pass_blocking` integer,
	`route_running` integer,
	`release` integer,
	`yac` integer,
	`jump_ball` integer,
	`blocking` integer,
	`run_blocking` integer,
	`pass_blocking` integer,
	`pass_rush` integer,
	`run_stop` integer,
	`tackling` integer,
	`coverage` integer,
	`awareness` integer,
	`ball_hawk` integer,
	`press` integer,
	`kick_power` integer,
	`kick_accuracy` integer,
	`clutch` integer,
	`hang_time` integer,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `player_stats` (
	`player_id` text NOT NULL,
	`season_id` text NOT NULL,
	`games_played` integer DEFAULT 0 NOT NULL,
	`passing_yards` integer DEFAULT 0,
	`passing_touchdowns` integer DEFAULT 0,
	`interceptions` integer DEFAULT 0,
	`completions` integer DEFAULT 0,
	`attempts` integer DEFAULT 0,
	`rushing_yards` integer DEFAULT 0,
	`rushing_touchdowns` integer DEFAULT 0,
	`carries` integer DEFAULT 0,
	`receiving_yards` integer DEFAULT 0,
	`receiving_touchdowns` integer DEFAULT 0,
	`receptions` integer DEFAULT 0,
	`targets` integer DEFAULT 0,
	`tackles` integer DEFAULT 0,
	`sacks` integer DEFAULT 0,
	`forced_fumbles` integer DEFAULT 0,
	`defensive_interceptions` integer DEFAULT 0,
	`field_goals_made` integer DEFAULT 0,
	`field_goals_attempted` integer DEFAULT 0,
	`extra_points_made` integer DEFAULT 0,
	`extra_points_attempted` integer DEFAULT 0,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	PRIMARY KEY(`player_id`, `season_id`),
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`season_id`) REFERENCES `seasons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `seasons` (
	`id` text PRIMARY KEY NOT NULL,
	`year` integer NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'upcoming' NOT NULL,
	`start_date` text,
	`end_date` text,
	`current_week` integer DEFAULT 0,
	`total_weeks` integer DEFAULT 18 NOT NULL,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `seasons_year_unique` ON `seasons` (`year`);--> statement-breakpoint
CREATE TABLE `team_stats` (
	`team_id` text NOT NULL,
	`season_id` text NOT NULL,
	`wins` integer DEFAULT 0 NOT NULL,
	`losses` integer DEFAULT 0 NOT NULL,
	`ties` integer DEFAULT 0 NOT NULL,
	`points_for` integer DEFAULT 0 NOT NULL,
	`points_against` integer DEFAULT 0 NOT NULL,
	`division_rank` integer,
	`conference_rank` integer,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	PRIMARY KEY(`team_id`, `season_id`),
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`season_id`) REFERENCES `seasons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `games` (
	`id` text PRIMARY KEY NOT NULL,
	`home_team_id` text NOT NULL,
	`away_team_id` text NOT NULL,
	`stadium_id` text NOT NULL,
	`season_id` text NOT NULL,
	`scheduled_date` text NOT NULL,
	`week` integer NOT NULL,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`home_score` integer DEFAULT 0 NOT NULL,
	`away_score` integer DEFAULT 0 NOT NULL,
	`quarter` integer DEFAULT 0 NOT NULL,
	`time_remaining` text DEFAULT '15:00',
	`possession` text,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	FOREIGN KEY (`home_team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`away_team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`stadium_id`) REFERENCES `stadiums`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`season_id`) REFERENCES `seasons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`possession`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `plays` (
	`id` text PRIMARY KEY NOT NULL,
	`game_id` text NOT NULL,
	`quarter` integer NOT NULL,
	`time` text NOT NULL,
	`down` integer NOT NULL,
	`distance` integer NOT NULL,
	`yard_line` integer NOT NULL,
	`play_type` text NOT NULL,
	`result` text NOT NULL,
	`yards_gained` integer DEFAULT 0 NOT NULL,
	`player_id` text,
	`description` text NOT NULL,
	`team_id` text NOT NULL,
	`is_scoring` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `team_game_stats` (
	`id` text PRIMARY KEY NOT NULL,
	`game_id` text NOT NULL,
	`team_id` text NOT NULL,
	`total_yards` integer DEFAULT 0 NOT NULL,
	`passing_yards` integer DEFAULT 0 NOT NULL,
	`rushing_yards` integer DEFAULT 0 NOT NULL,
	`passing_touchdowns` integer DEFAULT 0 NOT NULL,
	`rushing_touchdowns` integer DEFAULT 0 NOT NULL,
	`receiving_touchdowns` integer DEFAULT 0 NOT NULL,
	`turnovers` integer DEFAULT 0 NOT NULL,
	`time_of_possession` text DEFAULT '00:00',
	`first_downs` integer DEFAULT 0 NOT NULL,
	`third_down_conversions` integer DEFAULT 0 NOT NULL,
	`third_down_attempts` integer DEFAULT 0 NOT NULL,
	`penalties` integer DEFAULT 0 NOT NULL,
	`penalty_yards` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `saved_games` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`game_state` text NOT NULL,
	`season_id` text,
	`current_week` integer,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `user_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`theme` text DEFAULT 'system' NOT NULL,
	`sound_enabled` integer DEFAULT true NOT NULL,
	`notifications_enabled` integer DEFAULT true NOT NULL,
	`auto_save_enabled` integer DEFAULT true NOT NULL,
	`difficulty_level` text DEFAULT 'pro' NOT NULL,
	`game_speed` text DEFAULT 'normal' NOT NULL,
	`has_completed_tutorial` integer DEFAULT false NOT NULL,
	`tutorial_progress` text,
	`last_tutorial_step` text,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_settings_user_id_unique` ON `user_settings` (`user_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`email` text,
	`display_name` text,
	`avatar_url` text,
	`favorite_team_id` text,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`last_login_at` text,
	FOREIGN KEY (`favorite_team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_unique` ON `users` (`username`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `game_settings` (
	`id` text PRIMARY KEY DEFAULT 'default' NOT NULL,
	`selected_franchise_id` text,
	`selected_franchise_data` text,
	`current_season_id` text,
	`local_storage_migrated` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	`updated_at` text DEFAULT 'CURRENT_TIMESTAMP' NOT NULL,
	FOREIGN KEY (`selected_franchise_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`current_season_id`) REFERENCES `seasons`(`id`) ON UPDATE no action ON DELETE no action
);
