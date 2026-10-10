-- The game is not released yet: every /jogar address stays closed until this row is turned on.
INSERT INTO "feature_flags" ("key", "enabled") VALUES ('game', false)
ON CONFLICT DO NOTHING;
