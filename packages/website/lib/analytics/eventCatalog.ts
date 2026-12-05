import type { EventCatalog } from './types';

export const EVENT_CATALOG: EventCatalog = {
  $pageview: { source: 'browser', description: 'A page of the site or the game was opened' },
  newsletter_signup: {
    source: 'browser',
    description: "Someone joined the site's waiting list",
  },
  link_clicked: { source: 'browser', description: 'A link on the site was clicked' },
  auth_error_shown: {
    source: 'browser',
    description: 'An account screen showed an error, with its screen and code',
  },
  live_speed_changed: {
    source: 'browser',
    description: 'The player changed the speed of a live game',
  },
  live_paused: { source: 'browser', description: 'The player paused a live game' },
  live_play_replayed: {
    source: 'browser',
    description:
      'The player replayed the last play of a live game, at normal speed or in slow motion',
  },
  live_coach_decides_toggled: {
    source: 'browser',
    description: 'The player let the coach call their 4th downs, or took them back',
  },
  live_aggressiveness_changed: {
    source: 'browser',
    description:
      "The coach fixed the team's aggressiveness in a live game, or went back to automatic",
  },
  live_pause_menu_opened: {
    source: 'browser',
    description: "The player opened the live game's pause menu",
  },
  fourth_down_decision: {
    source: 'browser',
    description: 'The player answered a 4th-down prompt',
  },
  feature_used: {
    source: 'browser',
    description: 'The player used a part of the game named in the feature catalog',
  },
  demo_started: {
    source: 'browser',
    description: "A visitor's demo match began: the server answered the first step",
  },
  demo_finished: {
    source: 'browser',
    description:
      "A demo match ended at the first quarter's clock, with the score and how it was played to the end",
  },
  demo_signup_clicked: {
    source: 'browser',
    description: 'A visitor tapped the sign-up button at the end of the demo',
  },
  news_viewed: {
    source: 'browser',
    description:
      'The league news page was opened, from the career bar or from an old Central link, with the number of items shown',
  },
  news_filtered: {
    source: 'browser',
    description: 'The player chose a type on the league news page, or went back to all',
  },
  player_page_viewed: {
    source: 'browser',
    description:
      "A player's page was opened, from a news story's link, a league leader on the Standings or by its address, with the player's position",
  },
  job_status_viewed: {
    source: 'browser',
    description: "The player's job security was shown on the job page, with the job status",
  },
  press_question_viewed: {
    source: 'browser',
    description:
      "A pending press conference question was shown on the Central's decisions strip, with its kind",
    offDashboard:
      'The answered against expired chart already shows how many questions the players act on',
  },
  ranking_viewed: {
    source: 'browser',
    description:
      'The public coach ranking was opened on a board (week, season or career), by a signed-in coach or a visitor',
  },
  ideas_viewed: {
    source: 'browser',
    description:
      'The ideas board was opened by a signed-in player, with how many ideas were on screen and how many the player had already voted for',
  },
  market_viewed: {
    source: 'browser',
    description: 'The market page was shown on its Cap tab or its Free agents tab',
  },
  agenda_shown: {
    source: 'browser',
    description:
      "The Central's This week agenda was shown: once per visit and once more when the week advances, with how many items show and how many were pending before the cut of five",
  },
  agenda_item_opened: {
    source: 'browser',
    description: "An item of the Central's This week agenda was opened, with its type and position",
  },
  week_recap_viewed: {
    source: 'browser',
    description:
      "The Central opened the recap of the week a player just closed, from the card or the live game, with their team's outcome",
  },
  session_ended: {
    source: 'browser',
    description:
      'A visit to the game ended, by leaving or after 30 minutes idle: how long it lasted, the games started and finished, the last screen',
  },
  tutorial_shown: {
    source: 'browser',
    description: 'A tutorial was shown to the player',
  },
  tutorial_step_completed: {
    source: 'browser',
    description: 'The player finished a step of a tutorial, with its place among the steps',
  },
  tutorial_skipped: {
    source: 'browser',
    description: 'The player skipped a tutorial, with the step they left it on',
  },
  mvd_conversion_sent: {
    source: 'browser',
    description:
      'The browser sent a sign-up conversion to mamãe virei dev for a new account that came from its listing',
  },
  account_created: {
    source: 'server',
    description: "A game account was created, with the first visit's origin when one was kept",
  },
  game_login: { source: 'server', description: 'A player signed in to the game' },
  username_chosen: {
    source: 'server',
    description: 'A player whose account came from a sign-in provider chose their username',
  },
  franchise_chosen: { source: 'server', description: 'A player chose their franchise' },
  career_limit_reached: {
    source: 'server',
    description: 'A team pick was refused by a career limit, per account or for the whole game',
  },
  game_started: { source: 'server', description: "A player's live game kicked off" },
  play_called: {
    source: 'server',
    description: "A play ran in the player's own live game, the first one of the game marked",
  },
  game_finished: { source: 'server', description: "A player's game ended" },
  week_advanced: {
    source: 'server',
    description:
      'A player advanced their season a week: from the card, by simulating the rest of the playoffs, or from a watched round, and whether their team was out of the playoffs',
  },
  league_coaches_fired: {
    source: 'server',
    description:
      "A regular season closed and the league's AI teams were judged by the Black Monday rule, with how many fired their coach and how many of them for the owner's trust",
  },
  employed_offer_made: {
    source: 'server',
    description:
      'A team that fired its coach offered the job to an employed player, with the roster strength gap and the stable job score',
  },
  employed_offer_answered: {
    source: 'server',
    description:
      'An employed player took, declined or let expire an offer from a team that fired its coach, with the roster strength gap',
  },
  coach_dismissed: {
    source: 'server',
    description:
      'A weekly close dismissed the player from their team, with the reason, the week, the job score and the season goal',
  },
  job_offer_accepted: {
    source: 'server',
    description:
      'A dismissed player took a job offer, with its place in the list and the roster strength rank of the team',
  },
  press_answered: {
    source: 'server',
    description:
      'A player answered a press conference question, with its kind, the tone chosen, how many of their last answers used the tone and the total trust change',
  },
  press_question_expired: {
    source: 'server',
    description: 'A press conference question went unanswered until the next game was played',
  },
  ranking_visibility_changed: {
    source: 'server',
    description: 'A player showed or hid themselves on the public coach ranking',
  },
  free_agent_offer_made: {
    source: 'server',
    description:
      'A player offered a free agent a contract, with the result, the reason for a refusal and the position',
  },
  draft_viewed: {
    source: 'browser',
    description: 'A player opened the draft, with its state: on the clock, waiting or complete',
  },
  draft_pick_made: {
    source: 'server',
    description:
      'A prospect was drafted for the coach, by himself or by auto-pick, with the round and position',
  },
  draft_pick_passed: {
    source: 'server',
    description: "The coach's pick was passed, by choice or for lack of cap space",
  },
  draft_simulated: {
    source: 'server',
    description:
      'The coach moved the draft: next pick, to his pick or to the end, with the picks made',
  },
  renewals_viewed: {
    source: 'browser',
    description: 'A player opened the renewals page, with its window: open or closed',
  },
  renewal_offered: {
    source: 'server',
    description:
      'A player offered a renewal to one of their players, with the result and the level of interest when refused',
  },
  renewal_players_left: {
    source: 'server',
    description:
      "The coach's players whose contract ended without a renewal when the next season started",
  },
  trade_proposed: {
    source: 'server',
    description:
      'A player sent a trade to another team, with the result, the reason of an invalid one and how far a refused one was',
  },
  trade_proposal_answered: {
    source: 'server',
    description: "A player answered another team's trade proposal: accepted, declined or invalid",
  },
  draft_completed: {
    source: 'server',
    description: "A draft ended, with the rookies the coach's team signed",
  },
  player_released: {
    source: 'server',
    description: "A player released one of their team's players to free agency, with the position",
  },
  playoff_watch_opened: {
    source: 'server',
    description:
      'A player out of the playoffs opened a round, or one of its games, to watch, and whether they joined at kickoff, mid-way or at the end',
  },
  playoff_watch_ended: {
    source: 'server',
    description:
      'A watched playoff round, or game, reached its end, watched to the end or skipped to it',
  },
  playoffs_started: {
    source: 'server',
    description:
      "The regular season ended and the playoffs began, with the player's seed or none when the team missed them",
  },
  season_completed: {
    source: 'server',
    description:
      "The Super Bowl ended a season, with the champion and how far the player's team went",
  },
  season_started: {
    source: 'server',
    description: 'The player opened a new season after the offseason',
  },
  roster_status_changed: {
    source: 'server',
    description:
      'A player moved someone on their roster (active, inactive, IR, practice squad), and whether the player was injured',
  },
  player_injured: {
    source: 'server',
    description: "A player of the coach's team was hurt in a game",
  },
  settings_changed: { source: 'server', description: 'A player changed their game settings' },
  admin_career_fast_forwarded: {
    source: 'server',
    description:
      'An admin fast-forwarded a career through real weeks in /admin, and how the run ended',
    offDashboard:
      'An admin tool: the dashboards filter admin accounts out, so it is read in the event list',
  },
  admin_career_restarted: {
    source: 'server',
    description:
      'An admin deleted their career from the Central: restart, change team or reset season',
    offDashboard:
      'An admin tool: the dashboards filter admin accounts out, so it is read in the event list',
  },
  idea_submitted: {
    source: 'server',
    description:
      'A player sent an idea for approval, with whether they chose to be anonymous and how many ideas the account has sent in the last 7 days, this one included',
  },
  idea_voted: {
    source: 'server',
    description:
      "A player's vote on an idea was added or taken back, with the idea's id, which of the two it was and the idea's status",
  },
  card_generated: {
    source: 'server',
    description:
      'A coach created the share card of a completed season, with its finish and whether it shows a ranking position',
  },
  card_shared: {
    source: 'browser',
    description:
      "A coach downloaded their season card or copied its link, from the Central or the card's page",
  },
  card_link_opened: {
    source: 'browser',
    description:
      "A season card's public page was opened, by its own coach or by anyone else with the link",
  },
  card_deleted: {
    source: 'server',
    description:
      "A coach deleted their season card, from the Central or the card's page; its link answers not-found",
  },
  group_created: {
    source: 'server',
    description:
      'A coach created a friends group, with its id and how many groups the account is in after it',
  },
  group_joined: {
    source: 'server',
    description:
      "A coach joined a friends group, by typing its code or by an invite link, with the group's id and its member count after joining",
  },
  league_created: {
    source: 'server',
    description:
      "A coach created a friends league, with the hour of its daily deadline in the owner's time zone",
  },
  league_club_taken: {
    source: 'server',
    description:
      'A coach took a free club in a friends league, with how many humans hold a club after it and whether the league had already started',
  },
  league_started: {
    source: 'server',
    description: 'The owner started a friends league, with how many humans it began with',
  },
  league_ready_set: {
    source: 'server',
    description:
      'A member marked or cleared "ready" for the league\'s week, with the week and whether their own game was already played',
  },
  league_week_closed: {
    source: 'server',
    description:
      'A friends league closed a week, by everyone being ready, by the deadline or by the owner, with how many humans it had, how many were ready and for how many the AI played',
  },
  group_invite_opened: {
    source: 'browser',
    description:
      "A group's invite link was opened by a visitor or a signed-in player; the group's id is the link's utm_campaign",
  },
};
