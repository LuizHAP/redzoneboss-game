import type { CareerLimitScope } from '@endzone/league/services/career/types';
import type { ScenarioKey } from '@endzone/league/services/fastForward/scenario/scenarioKey';
import type {
  AggressivenessLevel,
  CoachChoice,
} from '@endzone/league/services/teamAggressiveness/types';
import type { DraftState } from '@endzone/shared/types/draft';
import type { IdeaStatus } from '@endzone/shared/types/ideas';
import type { DismissalReason, JobGoal, JobStatus } from '@endzone/shared/types/job';
import type { OfferReason } from '@endzone/shared/types/market';
import type { NewsType } from '@endzone/shared/types/news';
import type { PressKind, PressTone } from '@endzone/shared/types/press';
import type { RankingBoardKind } from '@endzone/shared/types/ranking';
import type { PlayoffFinish, PlayoffRound } from '@endzone/shared/types/season';
import type { SeasonCardFinish, SeasonCardFormat } from '@endzone/shared/types/seasonCard';
import type { TradeGap, TradeReason } from '@endzone/shared/types/trade';

import type { FeatureName } from './featureCatalog';
import type { PlayScreen } from './playScreens';
import type { TutorialEventProperties } from './tutorialEventProperties';

import type { AuthScreen } from '@game/lib/authErrors/types';

type NoProperties = Record<never, never>;

export type SignInMethod = 'email' | 'google' | 'apple' | 'discord';

export type GameResult = 'win' | 'loss' | 'tie';

export type AdvanceVia = 'card' | 'simulate_rest' | 'watch';

export type RecapOutcome =
  | GameResult
  | 'bye'
  | 'first_round_bye'
  | 'eliminated'
  | 'out_of_playoffs';

interface PlayoffWatch {
  view: 'round' | 'game';
  playoff_round: PlayoffRound;
  game_id: string | null;
}

export type NewsViewSource = 'central' | 'menu';

export type JobViewSource = 'job_page';

export type MarketTab = 'cap' | 'free_agents' | 'trades';

export type AgendaItemType =
  | 'first_game'
  | 'game'
  | 'press'
  | 'trades'
  | 'renewals'
  | 'draft'
  | 'roster_cut'
  | 'job_offer'
  | 'job';

export type SeasonCardShareMethod = 'download' | 'copy_link';

export type SeasonCardPlace = 'central' | 'card_page';

export interface BrowserEventProperties extends TutorialEventProperties {
  $pageview: { $current_url: string };
  newsletter_signup: { email: string; name: string; language: 'pt-BR'; timestamp: string };
  link_clicked: {
    from_page: string;
    to_page: string;
    link_url: string;
    link_target: string;
    link_text: string;
  };
  auth_error_shown: { screen: AuthScreen; code: string };
  live_speed_changed: { speed: 'instant' | 'fast' | 'normal' | 'detailed' };
  live_play_replayed: { speed: 'normal' | 'slow'; play_type: string };
  live_paused: NoProperties;
  mvd_conversion_sent: NoProperties;
  live_coach_decides_toggled: { enabled: boolean };
  live_aggressiveness_changed: {
    from: CoachChoice;
    to: CoachChoice;
    mode: 'manual' | 'automatic';
    level: AggressivenessLevel;
    quarter: number;
    score_diff: number;
  };
  live_pause_menu_opened: { trigger: 'esc' | 'fourth_down' | 'button' };
  fourth_down_decision: { decision: 'punt' | 'field_goal' | 'go_for_it' | 'auto' };
  feature_used: { feature: FeatureName };
  demo_started: NoProperties;
  demo_finished: { home_score: number; away_score: number; how: 'played' | 'simulated' };
  demo_signup_clicked: NoProperties;
  news_viewed: { source: NewsViewSource; count: number };
  news_filtered: { type: NewsType | 'all' };
  player_page_viewed: { source: 'news' | 'standings' | 'direct'; position: string };
  job_status_viewed: { source: JobViewSource; status: JobStatus };
  press_question_viewed: { kind: PressKind };
  ranking_viewed: { board: RankingBoardKind; signed_in: boolean };
  ideas_viewed: { idea_count: number; voted_count: number };
  market_viewed: { tab: MarketTab };
  agenda_shown: {
    item_count: number;
    pending_count: number;
    top_item: AgendaItemType | null;
    first_game: boolean;
    week: number;
  };
  agenda_item_opened: { item: AgendaItemType; position: number; item_count: number };
  draft_viewed: { state: DraftState };
  renewals_viewed: { state: 'open' | 'closed' };
  week_recap_viewed: {
    week: number;
    playoff_round: PlayoffRound | null;
    via: 'card' | 'live_game';
    outcome: RecapOutcome;
  };
  session_ended: {
    duration_seconds: number;
    games_started: number;
    games_finished: number;
    last_screen: PlayScreen;
  };
  card_shared: {
    card_id: string;
    method: SeasonCardShareMethod;
    format: SeasonCardFormat | null;
    place: SeasonCardPlace;
  };
  card_link_opened: { card_id: string; is_owner: boolean; signed_in: boolean };
  group_invite_opened: { signed_in: boolean };
}

export interface AccountOriginProperties {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referrer_domain: string | null;
}

export interface ServerEventProperties {
  account_created: { method: SignInMethod } & AccountOriginProperties;
  game_login: { method: SignInMethod };
  username_chosen: NoProperties;
  franchise_chosen: { team_id: string; team: string };
  career_limit_reached: { scope: CareerLimitScope };
  game_started: { game_id: string; week: number };
  play_called: {
    game_id: string;
    week: number;
    play_type: string;
    first_of_game: boolean;
    aggressiveness?: AggressivenessLevel;
  };
  game_finished: {
    game_id: string;
    week: number;
    result: GameResult;
    points_for: number;
    points_against: number;
    finished_by: 'snap' | 'simulated_rest';
    playoff_round: PlayoffRound | null;
  };
  /** `playoff`: the week closed was a playoff round. */
  week_advanced: {
    week: number;
    via: AdvanceVia;
    playoff: boolean;
    out_of_playoffs: boolean | null;
  };
  /** `firings`: AI teams fired by the close; `for_owner_trust`: how many of them for the owner's trust. */
  league_coaches_fired: { firings: number; for_owner_trust: number };
  /** `rank_gap`: the career team's strength rank minus the offering team's, positive when the offer is stronger. */
  employed_offer_made: { rank_gap: number; job_score: number };
  employed_offer_answered: { answer: 'accepted' | 'declined' | 'expired'; rank_gap: number };
  coach_dismissed: { reason: DismissalReason; week: number; job_score: number; goal: JobGoal };
  /** `position`: the place of the accepted offer in the list the player saw, from 1. */
  job_offer_accepted: { position: number; offer_strength_rank: number; week: number };
  /** `total_change`: the sum of the three trust changes the answer will make. */
  press_answered: { kind: PressKind; tone: PressTone; repeats: number; total_change: number };
  press_question_expired: { kind: PressKind };
  ranking_visibility_changed: { visible: boolean };
  /** `reason`: why a refused offer was turned down; null when it was accepted. */
  free_agent_offer_made: {
    result: 'accepted' | 'refused';
    reason: OfferReason | null;
    position: string;
  };
  player_released: { position: string };
  draft_pick_made: { by: 'coach' | 'auto'; round: number; position: string };
  draft_pick_passed: { reason: 'no_cap_space' | 'coach' };
  draft_simulated: { mode: 'next' | 'to_my_pick' | 'to_end'; picks: number };
  draft_completed: { rookies: number };
  /** `interest`: the level of a refusal for low interest; null otherwise. */
  renewal_offered: {
    result: 'accepted' | 'refused' | 'invalid';
    interest: 'warm' | 'cold' | null;
  };
  renewal_players_left: { count: number };
  /** `reason`: why an invalid trade was refused; `gap`: how far a refused one was. */
  trade_proposed: {
    result: 'accepted' | 'refused' | 'invalid';
    reason: TradeReason | null;
    gap: TradeGap | null;
    players_given: number;
    players_received: number;
  };
  trade_proposal_answered: { answer: 'accepted' | 'declined' | 'invalid' };
  playoff_watch_opened: PlayoffWatch & { joined: 'kickoff' | 'in_progress' | 'final' };
  playoff_watch_ended: PlayoffWatch & { ended_by: 'watched' | 'skipped_to_end' };
  playoffs_started: { year: number; seed: number | null };
  season_completed: { year: number; champion_team: string; finish: PlayoffFinish | 'missed' };
  season_started: { year: number; season_number: number };
  roster_status_changed: { status: string; position: string; injured: boolean };
  player_injured: { position: string; weeks: number | 'season'; starter: boolean };
  settings_changed: { settings: string[] };
  admin_career_fast_forwarded: {
    career_id: string;
    team_id: string;
    owner_is_admin: boolean;
    target: 'week' | 'regular_season_end' | 'super_bowl' | 'next_season' | 'scenario';
    target_week: number | null;
    outcome: 'reached' | 'failed' | 'cancelled' | 'abandoned';
    from_year: number;
    from_week: number;
    to_year: number;
    to_week: number;
    /** The scenario and its round, null for a calendar target */
    scenario: ScenarioKey | null;
    /** Team games whose result a scenario run chose, null for a calendar target */
    steered_games: number | null;
    /** Seed variations a scenario run tried in all, null for a calendar target */
    attempts: number | null;
  };
  admin_career_restarted: {
    tool: 'restart' | 'change_team' | 'reset_season';
    career_id: string;
    team_id: string;
    careers_deleted: number;
    from_year: number;
    from_week: number;
  };
  idea_submitted: { anonymous: boolean; ideas_this_week: number };
  idea_voted: { idea_id: string; voted: boolean; status: IdeaStatus };
  card_generated: { card_id: string; year: number; finish: SeasonCardFinish; ranked: boolean };
  card_deleted: { card_id: string; place: SeasonCardPlace };
  group_created: { group_id: string; groups_of_account: number; league?: boolean };
  group_joined: {
    group_id: string;
    via: 'code' | 'link';
    member_count: number;
    league?: boolean;
  };
  league_created: { group_id: string; deadline_hour: number };
  league_club_taken: { group_id: string; humans: number; after_start: boolean };
  league_started: { group_id: string; humans: number };
  league_ready_set: { group_id: string; week: number; ready: boolean; game_played: boolean };
  league_week_closed: {
    group_id: string;
    week: number;
    via: 'all_ready' | 'deadline' | 'owner';
    humans: number;
    humans_ready: number;
    ai_played: number;
  };
}
