# Week Simulation Flow

## User Experience

1. **Dashboard Access**: User navigates to `http://localhost:5173/dashboard`
2. **Game Selection**: User clicks "play game" button on the dashboard
3. **Game Start**: Coin Toss screen appears
4. **Game Simulation**: User's game is simulated play-by-play
5. **Background Simulation**: After user's game starts, the remaining 15 games of the week are simulated in background

## Backend Flow

1. **User's Game**: When user selects "play game", their game is simulated with full play-by-play detail
2. **Background Simulation**: `BackgroundGameSimulationService.startWeekSimulation()` is called with:
   - `week`: Current week number
   - `seasonId`: Current season ID
   - `excludeGameId`: User's game ID (excluded from background simulation)
   - `simulationSpeed`: 'normal' by default

3. **Background Games**: All non-user games with status `scheduled` are simulated in parallel using `setInterval`
   - Each game progresses play-by-play at a slower pace
   - Games are tracked in `workers` Map
   - Game state is updated in database after each play

## Key Points

- Only games with `status = 'scheduled'` are picked up for background simulation
- User's game is excluded from background simulation
- Background games run in parallel, each with their own interval
- Game state includes: quarter, timeRemaining, yardLine, down, distance, possession, scores
- Player statistics are tracked for all games (user + background)

## Current Issue

Minnesota (team-min) and Green Bay (team-gb) are not being loaded in background simulation.
Their game shows as `completed` immediately after week simulation starts, suggesting
they may be completing before background simulation begins.
