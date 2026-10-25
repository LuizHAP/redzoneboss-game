-- Each real team's logo, served by the site from public/teamLogos (ESPN's logos, copied).
-- Loading the demo league clears them again: it must never show a real logo.
UPDATE "public"."teams" AS t
SET "logo_url" = logos.logo_url
FROM (VALUES
  ('team-buf', '/teamLogos/buf.png'),
  ('team-mia', '/teamLogos/mia.png'),
  ('team-nep', '/teamLogos/ne.png'),
  ('team-nyj', '/teamLogos/nyj.png'),
  ('team-bal', '/teamLogos/bal.png'),
  ('team-cin', '/teamLogos/cin.png'),
  ('team-cle', '/teamLogos/cle.png'),
  ('team-pit', '/teamLogos/pit.png'),
  ('team-hou', '/teamLogos/hou.png'),
  ('team-ind', '/teamLogos/ind.png'),
  ('team-jax', '/teamLogos/jax.png'),
  ('team-ten', '/teamLogos/ten.png'),
  ('team-den', '/teamLogos/den.png'),
  ('team-kc', '/teamLogos/kc.png'),
  ('team-lv', '/teamLogos/lv.png'),
  ('team-lac', '/teamLogos/lac.png'),
  ('team-dal', '/teamLogos/dal.png'),
  ('team-nyg', '/teamLogos/nyg.png'),
  ('team-phi', '/teamLogos/phi.png'),
  ('team-was', '/teamLogos/was.png'),
  ('team-chi', '/teamLogos/chi.png'),
  ('team-det', '/teamLogos/det.png'),
  ('team-gb', '/teamLogos/gb.png'),
  ('team-min', '/teamLogos/min.png'),
  ('team-atl', '/teamLogos/atl.png'),
  ('team-car', '/teamLogos/car.png'),
  ('team-no', '/teamLogos/no.png'),
  ('team-tb', '/teamLogos/tb.png'),
  ('team-ari', '/teamLogos/ari.png'),
  ('team-lar', '/teamLogos/lar.png'),
  ('team-sf', '/teamLogos/sf.png'),
  ('team-sea', '/teamLogos/sea.png')
) AS logos(id, logo_url)
WHERE t.id = logos.id;
