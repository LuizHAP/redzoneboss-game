-- The league rules the game used as constants, with today's values. Careers can get their own
-- rows later; the game reads the 'default' one.
INSERT INTO "league_rules" (
	"id",
	"salary_cap",
	"salary_floor",
	"rookie_minimum_salary",
	"veteran_minimum_salary",
	"active_roster_limit",
	"practice_squad_limit",
	"regular_season_weeks",
	"playoff_wild_cards_per_conference"
) VALUES ('default', 255400000, 214650000, 795000, 1125000, 53, 16, 18, 3)
ON CONFLICT DO NOTHING;
