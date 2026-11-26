export const FEATURES = {
  'central.division_table': "The Central's division table link to the standings",
  'central.no_games': "The Central's link to the schedule on a week without a game",
  'central.offseason_summary': "The Central's offseason summary link to the roster",
  'central.bracket': "The Central's links from the playoffs and the season's honors to the bracket",
  news: 'The league news page opening',
  'player.page': "A player's page opening",
  'central.job': "The Central's decisions strip row that warns of the job and links the job page",
  job_security: 'The job page opening',
  market: 'The market page opening',
  'market.recommended': "The free agents' Recommended view, or the week 1 box's link to it",
  draft: 'The draft page opening',
  'central.draft': "The Central's decisions strip row that links the draft to the draft page",
  'draft.recommended': "The big board's Recommended chip",
  renewals: 'The renewals page opening',
  'central.renewals':
    "The Central's decisions strip row that links the renewals to the renewals page",
  'market.trades': "The market page's Trades tab opening",
  'central.trade_proposals':
    "The Central's decisions strip row that links the trade offers to the Trades tab",
  'central.roster_cut':
    "The Central's decisions strip row that links a roster over the limit to the roster",
  ranking: 'The public coach ranking page opening',
  press_conference: 'A press conference question answered on the Central',
  'central.simulate_rest': "The week card's button that simulates the rest of the playoffs",
  'central.watch_games': "The week card's button that opens the playoff round to watch",
  'live.player_stats_tab': "A tab of the live game's player stats panel",
  'live.pause_menu_tab': "A tab of the live game's pause menu",
  'live.replay': "The live field's Replay of the last play",
  'live.player_hover': 'A player on the live field shown by hover or tap, once per page',
  'header.theme_switch': "The game header's theme switch",
  'header.account_menu': "The game header's account menu opening",
  'header.profile_link': "The account menu's link to the profile",
  'header.whats_new_link': "The account menu's link to What's new",
  'header.sign_out': "The account menu's sign out",
} as const satisfies Record<string, string>;

export type FeatureName = keyof typeof FEATURES;
