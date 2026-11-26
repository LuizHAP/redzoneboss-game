CREATE INDEX "player_stats_season_id_idx" ON "player_stats" USING btree ("season_id");--> statement-breakpoint
CREATE INDEX "team_stats_season_id_idx" ON "team_stats" USING btree ("season_id");--> statement-breakpoint
CREATE INDEX "plays_game_id_idx" ON "plays" USING btree ("game_id");--> statement-breakpoint
CREATE INDEX "career_job_standings_game_id_idx" ON "career_job_standings" USING btree ("game_id");--> statement-breakpoint
CREATE INDEX "career_game_points_game_id_idx" ON "career_game_points" USING btree ("game_id");--> statement-breakpoint
CREATE INDEX "career_players_player_id_idx" ON "career_players" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "career_trade_players_player_id_idx" ON "career_trade_players" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "offseason_player_changes_player_id_idx" ON "offseason_player_changes" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "offseason_player_changes_replaced_by_idx" ON "offseason_player_changes" USING btree ("replaced_by");