# Contract: the franchise addresses after a career tool

| Address                                                           | Who lands there                       | Behaviour                                                                                                                                         |
| ----------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/play/franchise?restarted=true` (`gamePaths.franchiseRestarted`) | an admin after Restart or Change Team | team selection as for a new player; shows the line "Your career was deleted. Choose a team to start again." when the signed-in player is an admin |
| `/play/franchise`                                                 | anyone without a career               | unchanged                                                                                                                                         |

`restarted` is read in `packages/website/app/play/franchise/page.tsx` next to `team`. The page passes `careerDeleted: boolean` to `FranchiseScreen`: true only when `restarted === 'true'` and `player.admin`. For a player with a career the page still redirects to the Central, as today. The address carries no state to trust: the line is information, not a permission.

`FranchiseScreen` props (`packages/website/game/screens/franchiseScreen/franchiseScreen.tsx`): `franchises`, `teamDetails` (`isChangingFranchise` was removed) and `careerDeleted: boolean` (new, required). The line is an `Alert` with `variant="success"` and `role="status"`, above the heading.
