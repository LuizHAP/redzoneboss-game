/**
 * Engine State — the single flat state object owned by `useGameEngine`.
 *
 * The split-context architecture (Plan 04-03) exposes five *slices* to
 * consumers, but the engine itself keeps ONE `useState` holding the union of
 * those slices. That is deliberate and behavior-preserving: the 13 actions
 * ported from the monolithic `GamePlayProvider` read and write across slice
 * boundaries inside a single `setState` closure (e.g. `pauseGame` reads
 * `currentWeek` while writing `isPaused`; `executePlayAsync` writes
 * `gameState` + `plays` + stats + `tacticalPrompt` atomically). Splitting the
 * store itself would change update batching and ordering, which is exactly the
 * gameplay regression this phase must avoid.
 *
 * The composing provider (Plan 04-05) slices this object into the five
 * memoized context values; the engine never does.
 */

import type { GameStaticState, GameLiveState, GamePlaysState, GameUiState } from './types';

/** Flat union of the four data slices — the engine's `useState` shape. */
export type GameEngineState = GameStaticState & GameLiveState & GamePlaysState & GameUiState;

/**
 * Initial engine state.
 *
 * Ported verbatim from `lib/gamePlay.tsx`'s `initialState`; field values are
 * unchanged so a fresh engine mount is indistinguishable from a fresh
 * `GamePlayProvider` mount.
 */
export const initialState: GameEngineState = {
  gameId: null,
  gameState: null,
  homeTeam: null,
  awayTeam: null,
  userTeamId: null,
  plays: [],
  homeTeamStats: null,
  awayTeamStats: null,
  playerStats: [],
  isPlaying: false,
  isPaused: false,
  isAwaitingDecision: false,
  tacticalPrompt: null,
  speed: 'fast',
  isLoading: false,
  error: null,
  playError: null,
  lastPlayOutcome: null,
  fieldHighlights: [],
  aggressiveness: null,
  ceremonyPhase: 'none',
  coinTossResult: null,
  kickoffResult: null,
  isSimulatingInstantly: false,
  backgroundGames: [],
  currentWeek: 1,
  openedFinished: false,
  aiDecisionMaker: false,
};
