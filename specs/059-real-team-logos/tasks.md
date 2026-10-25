# Tasks: The Real Teams' Logos in the Game

- [x] T001 The 32 ESPN logos (owner's choice, 2026-10-25) in `public/teamLogos/`, resized to 256 px;
      their dark-background versions in `public/teamLogos/dark/`
- [x] T002 Migration filling `teams.logo_url`; the franchises test checks 32 distinct logos whose
      light and dark files exist
- [x] T003 Demo league clears `logo_url`; its test failed without the change
- [x] T004 `TeamMark`: dark version in the dark theme (`teamLogoForTheme`), the box when the image
      fails to load; tests
- [x] T005 `TeamMark` on the franchise card and modal, schedule card and header, roster header, live
      scoreboard and division standings; tests on the card, scoreboard and standings
- [x] T006 Contact sheet of the 32 logos at 56 and 20 px on the light and dark backgrounds (dark
      variants fix the Rams, Giants and Jets)
- [ ] T007 Gates, OpenQodex, push, `yarn ci:local`, PR
- [ ] T008 After the deploy: the logos on redzoneboss.com/play, light and dark
