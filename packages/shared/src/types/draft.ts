import type { RosterNeed } from './rosterNeeds';

export type DraftState = 'on_clock' | 'waiting' | 'complete';

export type PotentialGrade = 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D';

export interface BoardProspect {
  id: string;
  name: string;
  position: string;
  age: number;
  college: string;
  rangeLow: number;
  rangeHigh: number;
  potential: PotentialGrade;
  rank: number;
}

export interface DraftedProspect extends BoardProspect {
  overall: number;
  salary: number;
  years: number;
}

export interface DraftTeamMark {
  id: string;
  city: string;
  name: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
}

export interface DraftPickView {
  overall: number;
  round: number;
  pickInRound: number;
  team: DraftTeamMark;
  outcome: 'pending' | 'drafted' | 'passed';
  madeBy: 'coach' | 'auto' | 'ai' | null;
  prospect: DraftedProspect | null;
  isCoach: boolean;
}

export interface DraftNeed {
  position: string;
  missingStarters: number;
  missingBackups: number;
  oldStarters: number;
}

export interface DraftPageData {
  draftId: string;
  totalPicks: number;
  picksMade: number;
  classSize: number;
  state: DraftState;
  currentPick: DraftPickView | null;
  currentSalary: number | null;
  coachPicksLeft: number;
  board: BoardProspect[];
  feed: DraftPickView[];
  coachPicks: DraftPickView[];
  needs: DraftNeed[];
  rosterNeeds: RosterNeed[];
  rosterWarning: { active: number; practiceSquad: number } | null;
  rookiePayroll: number;
}

export interface DraftSlotLabel {
  overall: number;
  round: number;
  pickInRound: number;
}

export interface DraftBlockData {
  state: DraftState;
  currentOverall: number | null;
  currentSlot: DraftSlotLabel | null;
  nextCoachSlot: DraftSlotLabel | null;
  totalPicks: number;
  classSize: number;
  coachPickCount: number;
  coachPicksLeft: number;
  rookiesSigned: number;
  rookiePayroll: number;
  topPick: (DraftedProspect & { slot: DraftSlotLabel }) | null;
  rosterOver: { active: number; limit: number } | null;
}
