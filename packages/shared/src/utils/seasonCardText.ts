import type {
  SeasonCardFacts,
  SeasonCardFinish,
  SeasonCardLine,
  SeasonCardText,
} from '../types/seasonCard';

export const SEASON_CARD_FOOTER =
  'Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times';
export const SEASON_CARD_SITE = 'redzoneboss.com';

// The game's own labels say "Super Bowl" and "Wild Card", which are marks.
const RESULTS: Record<SeasonCardFinish, string> = {
  champion: 'Campeão',
  super_bowl: 'Vice-campeão',
  conference: 'Eliminado na final da conferência',
  divisional: 'Eliminado nas semifinais da conferência',
  wild_card: 'Eliminado na primeira rodada dos playoffs',
  missed: 'Fora dos playoffs',
};

function upper(text: string): SeasonCardLine {
  return { text, uppercase: true };
}

function plain(text: string): SeasonCardLine {
  return { text, uppercase: false };
}

export function seasonCardText(facts: SeasonCardFacts): SeasonCardText {
  const result = RESULTS[facts.finish];
  const record = `${facts.wins}-${facts.losses}-${facts.ties}`;

  return {
    wordmark: [upper('REDZONE'), upper('BOSS')],
    season: upper(`Temporada ${facts.year}`),
    city: upper(facts.city),
    coach: plain(`Técnico ${facts.username}`),
    result: upper(result),
    recordLabel: upper('Campanha'),
    record: plain(record),
    pointsLabel: upper('Pontos'),
    pointsFor: plain(String(facts.pointsFor)),
    pointsForLabel: plain('a favor'),
    pointsAgainst: plain(String(facts.pointsAgainst)),
    pointsAgainstLabel: plain('contra'),
    ranking:
      facts.rankingPosition === null
        ? null
        : plain(`${facts.rankingPosition}º no ranking de técnicos`),
    footer: plain(SEASON_CARD_FOOTER),
    site: plain(SEASON_CARD_SITE),
    headline: `${facts.username} fechou a temporada ${facts.year}: ${result}, ${record}`,
    metaTitle: `${facts.username} · Temporada ${facts.year} · Redzone Boss`,
    metaDescription: `${result}, campanha ${record}. Um card de Redzone Boss.`,
  };
}
