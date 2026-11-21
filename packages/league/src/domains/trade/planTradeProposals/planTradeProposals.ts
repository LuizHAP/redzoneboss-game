import { startsAtPosition } from '../../market/startsAtPosition/startsAtPosition';
import type { Random } from '../../offseason/types';
import { valueToTeam } from '../playerValue/playerValue';
import { answerFor } from '../tradeAnswer/tradeAnswer';
import { AI_MAX_PROPOSALS_PER_WEEK, AI_PROPOSES_CHANCE } from '../tradeThresholds/tradeThresholds';
import type { TradeRosterPlayer, TradeSide } from '../types';
import { validateTrade } from '../validateTrade/validateTrade';

export interface ProposingTeam {
  teamId: string;
  players: TradeRosterPlayer[];
  hasPending: boolean;
}

export interface ProposalPlan {
  coach: TradeSide;
  teams: ProposingTeam[];
  cap: number;
  minimumSalary: number;
  /** Players traded this week, never asked for or offered again before it closes */
  excluded: string[];
}

export interface PlannedProposal {
  teamId: string;
  ask: string;
  offer: string;
}

const ASK_CANDIDATES = 5;

function startsFor(player: TradeRosterPlayer, team: TradeRosterPlayer[]): boolean {
  const others = team.filter(
    (p) => p.status === 'active' && p.position === player.position && p.playerId !== player.playerId
  );
  return startsAtPosition(
    player.position,
    player.overall,
    others.map((p) => p.overall)
  );
}

function proposalOf(plan: ProposalPlan, team: ProposingTeam, asked: string[]) {
  const usable = (p: TradeRosterPlayer) =>
    p.status === 'active' && !plan.excluded.includes(p.playerId);
  const byValue = (players: TradeRosterPlayer[], to: TradeRosterPlayer[]) =>
    players
      .map((player) => ({ player, value: valueToTeam(player, to, plan.minimumSalary) }))
      .filter((entry) => entry.value > 0)
      .sort((a, b) => b.value - a.value || a.player.playerId.localeCompare(b.player.playerId))
      .map((entry) => entry.player);
  const asks = byValue(
    plan.coach.players.filter(
      (p) => usable(p) && !asked.includes(p.playerId) && startsFor(p, team.players)
    ),
    team.players
  ).slice(0, ASK_CANDIDATES);
  const offers = byValue(
    team.players.filter((p) => usable(p) && !startsFor(p, team.players)),
    plan.coach.players
  );
  const side: TradeSide = { teamId: team.teamId, players: team.players, payrollMode: 'current' };
  for (const ask of asks) {
    for (const offer of offers) {
      if (!answerFor(team.players, [ask], [offer], plan.minimumSalary).accepts) continue;
      const invalid = validateTrade({
        coach: plan.coach,
        otherTeamId: team.teamId,
        other: side,
        give: [ask.playerId],
        receive: [offer.playerId],
        cap: plan.cap,
      });
      if (invalid === null)
        return { teamId: team.teamId, ask: ask.playerId, offer: offer.playerId };
    }
  }
  return null;
}

// Teams go in id order and each acts with a fixed chance, so a seed always plans the same week.
// The offer is the best player for the coach that the team's own rule would still accept.
export function planTradeProposals(plan: ProposalPlan, random: Random): PlannedProposal[] {
  const proposals: PlannedProposal[] = [];
  for (const team of [...plan.teams].sort((a, b) => a.teamId.localeCompare(b.teamId))) {
    if (random.next() >= AI_PROPOSES_CHANCE) continue;
    if (team.hasPending) continue;
    const proposal = proposalOf(
      plan,
      team,
      proposals.map((p) => p.ask)
    );
    if (proposal !== null) proposals.push(proposal);
    if (proposals.length >= AI_MAX_PROPOSALS_PER_WEEK) break;
  }
  return proposals;
}
