export const FEATURES = {
  'central.division_table': "The Central's division table link to the standings",
  'central.roster_pulse': "The Central's roster pulse link to the roster",
  'central.team_calendar': "The Central's calendar link to the full schedule",
  'central.no_games': "The Central's link to the schedule on a week without a game",
  'central.offseason_summary': "The Central's offseason summary link to the roster",
  'central.bracket': "The Central's links from the playoffs and the season's honors to the bracket",
  'central.news': "The Central's league news block link to the news page",
  news: 'The league news page opening',
  'central.job': "The Central's job security block link to the job page",
  job_security: 'The job page opening',
  ranking: 'The public coach ranking page opening',
  press_conference: 'A press conference question answered on the Central',
  'central.simulate_rest': "The week card's button that simulates the rest of the playoffs",
  'central.watch_games': "The week card's button that opens the playoff round to watch",
  'live.player_stats_tab': "A tab of the live game's player stats panel",
  'live.pause_menu_tab': "A tab of the live game's pause menu",
  'header.theme_switch': "The game header's theme switch",
  'header.account_menu': "The game header's account menu opening",
  'header.profile_link': "The account menu's link to the profile",
  'header.sign_out': "The account menu's sign out",
} as const satisfies Record<string, string>;

export type FeatureName = keyof typeof FEATURES;
