import { formatRecord, teamFullName, teamNickname } from '../../newsFormat/newsFormat';
import type { NewsDraft, WeekNewsInput } from '../../types';

export function playoffPictureNews(input: WeekNewsInput): NewsDraft[] {
  const facts = input.playoffFacts;
  if (!facts) return [];
  const drafts: NewsDraft[] = [];

  for (const winner of facts.divisionWinners) {
    const nickname = teamNickname(input.teams, winner.teamId);
    const full = teamFullName(input.teams, winner.teamId);
    if (nickname === null || full === null) continue;
    drafts.push({
      type: 'playoffs',
      importance: 2,
      title: `${nickname} win the ${winner.conference} ${winner.division}`,
      body: `${full} finished ${formatRecord(winner)} and took the division title.`,
      teamIds: [winner.teamId],
      playerIds: [],
      gameId: null,
      subject: `division:${winner.conference}:${winner.division}`,
      factKey: `division:${winner.conference}:${winner.division}`,
    });
  }
  for (const seed of facts.topSeeds) {
    const nickname = teamNickname(input.teams, seed.teamId);
    const full = teamFullName(input.teams, seed.teamId);
    if (nickname === null || full === null) continue;
    drafts.push({
      type: 'playoffs',
      importance: 3,
      title: `${nickname} take the ${seed.conference}'s No. 1 seed`,
      body: `${full} finished ${formatRecord(seed)} and own the top seed in the ${seed.conference}.`,
      teamIds: [seed.teamId],
      playerIds: [],
      gameId: null,
      subject: `seed1:${seed.conference}`,
      factKey: `seed1:${seed.conference}`,
    });
  }
  return drafts;
}
