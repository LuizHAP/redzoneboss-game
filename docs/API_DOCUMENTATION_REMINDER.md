# API Documentation Maintenance Reminder

## ⚠️ IMPORTANT: UPDATE INSOMNIA COLLECTION

**BEFORE COMMITTING ANY API CHANGES, YOU MUST UPDATE THE INSOMNIA COLLECTION!**

### Why This Matters

- The Insomnia collection (`insomnia.json`) is the single source of truth for API testing
- Frontend developers rely on this collection to understand and test API endpoints
- Outdated documentation leads to integration issues and wasted development time
- Keeping the collection current ensures consistent API contracts across the team

### When to Update

Update `docs/insomnia.json` when you:

1. **Add a new endpoint** - Create a new request in the appropriate group
2. **Modify an existing endpoint** - Update URL, method, params, or body
3. **Remove an endpoint** - Remove the request from the collection
4. **Change request/response structure** - Update example bodies and expected responses
5. **Add, remove, or modify parameters** - Update path/query/header definitions
6. **Change authentication requirements** - Update environment or auth settings

### How to Update

1. Open Insomnia
2. Import `docs/insomnia.json` (or use the import feature)
3. Make your changes:
   - Add/modify requests
   - Update headers, body, params
   - Organize into appropriate request groups
4. Export the collection:
   - Click "Export" in the workspace menu
   - Select the Endzone Simulator workspace
   - Export as JSON to `docs/insomnia.json`
5. Verify the changes in git diff
6. Commit both the code changes and the updated `insomnia.json`

### Quick Reference

| Change Type                | Action Required                  |
| -------------------------- | -------------------------------- |
| New route file             | Add new request group + requests |
| New route in existing file | Add new request                  |
| Modified route             | Update existing request          |
| Deprecated route           | Mark with "DEPRECATED" prefix    |
| Removed route              | Remove request                   |

### Current API Structure

```
Endzone Simulator API
├── Health
│   └── GET /health
├── Database
│   └── GET /database
├── Franchises
│   ├── GET /franchises
│   ├── GET /franchises/:id
│   ├── GET /franchises/:id/stadium
│   └── GET /franchises/:id/roster
├── Stadiums
│   └── GET /stadiums
├── Users
│   ├── POST /users/sync
│   ├── POST /users
│   ├── GET /users/:userId
│   ├── GET /users/:userId/profile
│   ├── PUT /users/:userId/profile
│   ├── GET /users/:userId/settings
│   ├── PUT /users/:userId/settings
│   ├── GET /users/:userId/team
│   ├── POST /users/:userId/team
│   ├── PUT /users/:userId/team
│   ├── DELETE /users/:userId/team
│   ├── GET /users/:userId/onboarding
│   ├── PUT /users/:userId/onboarding
│   └── POST /users/:userId/onboarding/complete
├── Rosters
│   ├── GET /rosters/:franchiseId
│   └── GET /rosters/player/:playerId
├── Game Settings
│   └── GET /game-settings
├── Standings
│   ├── GET /standings
│   ├── GET /standings/seasons
│   ├── GET /standings/rankings
│   ├── GET /standings/team/:teamId/stats
│   ├── GET /standings/team/:teamId/record
│   ├── GET /standings/players/stats
│   ├── GET /standings/games
│   └── GET /standings/compare/:teamId1/:teamId2
├── Schedule
│   ├── POST /schedule/season
│   ├── GET /schedule/season/current
│   ├── PUT /schedule/season/current
│   ├── POST /schedule/generate
│   ├── GET /schedule/week/:week
│   ├── GET /schedule/week/:week/live-status
│   ├── GET /schedule/team/:teamId
│   ├── POST /schedule/game/:gameId/simulate
│   ├── POST /schedule/game/:gameId/reset
│   ├── POST /schedule/advance-week
│   ├── POST /schedule/playoffs/generate
│   ├── GET /schedule/playoffs/bracket
│   └── POST /schedule/reset-season
├── Games
│   ├── GET /games/:gameId
│   ├── GET /games/:gameId/details
│   └── GET /games/:gameId/plays
├── Simulation
│   ├── POST /simulation/game/:gameId
│   ├── POST /simulation/week
│   ├── POST /simulation/games
│   ├── GET /simulation/preview/:gameId
│   └── POST /simulation/recalculate-stats
├── OVR
│   └── GET /ovr/:franchiseId
├── Player Stats
│   └── GET /player-stats
└── Player Development
    └── GET /player-development
```

### Environment Variables

| Variable   | Value                       | Description        |
| ---------- | --------------------------- | ------------------ |
| `baseUrl`  | `http://localhost:3001/api` | Local API base URL |
| `protocol` | `http`                      | HTTP protocol      |
| `host`     | `localhost`                 | API host           |
| `port`     | `3001`                      | API port           |
| `basePath` | `/api`                      | API base path      |

### Best Practices

1. **Use descriptive names**: Request names should clearly indicate what they do
2. **Add descriptions**: Include helpful descriptions for each request
3. **Use proper grouping**: Organize requests by resource/feature
4. **Test after updating**: Verify the collection works after changes
5. **Commit together**: Always commit API code and collection updates together
6. **Review changes**: Check git diff to ensure changes are intentional

---

**Remember: No API change is complete until the Insomnia collection is updated!**
