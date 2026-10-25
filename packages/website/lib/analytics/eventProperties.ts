import type { FeatureName } from './featureCatalog';

type NoProperties = Record<never, never>;

export type SignInMethod = 'email' | 'google' | 'apple' | 'discord';

export type GameResult = 'win' | 'loss' | 'tie';

export interface BrowserEventProperties {
  $pageview: { $current_url: string };
  newsletter_signup: { email: string; name: string; language: 'pt-BR'; timestamp: string };
  link_clicked: {
    from_page: string;
    to_page: string;
    link_url: string;
    link_target: string;
    link_text: string;
  };
  live_speed_changed: { speed: 'instant' | 'fast' | 'normal' | 'detailed' };
  live_paused: NoProperties;
  live_coach_decides_toggled: { enabled: boolean };
  fourth_down_decision: { decision: 'punt' | 'field_goal' | 'go_for_it' | 'auto' };
  feature_used: { feature: FeatureName };
}

export interface ServerEventProperties {
  account_created: { method: SignInMethod };
  game_login: { method: SignInMethod };
  username_chosen: NoProperties;
  franchise_chosen: { team_id: string; team: string };
  game_started: { game_id: string; week: number };
  game_finished: {
    game_id: string;
    week: number;
    result: GameResult;
    points_for: number;
    points_against: number;
    finished_by: 'snap' | 'simulated_rest';
  };
  week_advanced: { week: number };
  roster_status_changed: { status: string; position: string };
  settings_changed: { settings: string[] };
}
