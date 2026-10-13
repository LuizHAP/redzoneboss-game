-- The 2026 league, for the real rosters: the cap their 2026 contracts imply ($301.1M, the floor
-- kept at the same share of it), 55 active players for the two game-day elevations, and 17 on the
-- practice squad for the international pathway player.
UPDATE "league_rules"
SET
	"salary_cap" = 301100000,
	"salary_floor" = 253050000,
	"active_roster_limit" = 55,
	"practice_squad_limit" = 17,
	"updated_at" = now()::text
WHERE "id" = 'default';
