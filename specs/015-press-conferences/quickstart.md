# Quickstart: validate press conferences

1. **Rules**: `yarn workspace @endzone/league run test src/domains/press` (kind, effect, repetition,
   the texts: four answers of four tones for every kind, no placeholder left).
2. **Weekly close**: `yarn workspace @endzone/league run test src/services/press` (a game opens one
   question and expires the old one, a bye opens none, a repeat adds none, answering once, the effect
   reaching the next trust, a dismissal expiring the question).
3. **Season**: a simulated season keeps one pending question after every game and no two at once.
4. **Block**: `yarn workspace @endzone/website run test game/components/hq/pressBlock`.
5. **Whole gate**: `yarn typecheck`, `yarn lint`, `yarn test`, `yarn ci:local <head>`.
6. **In the browser** (owner): advance a week, answer on the Central and watch the Cargo block's values
   move by the effect shown; compare with the `HqPress` artboards at 1440 and 400 px.
