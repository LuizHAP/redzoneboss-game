-- The real league's names. A local capture session swaps them for the demo league's
-- (yarn db:demo-league); the real project only ever gets these.
INSERT INTO "league_identity" (
  "id", "league_name", "league_short_name", "afc_name", "nfc_name",
  "afc_full_name", "nfc_full_name", "final_game_name"
) VALUES (
  'default', 'NFL', 'NFL', 'AFC', 'NFC',
  'American Football Conference', 'National Football Conference', 'Super Bowl'
)
ON CONFLICT DO NOTHING;
