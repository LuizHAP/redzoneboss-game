import { DIVISIONS, nflRotation } from '../nflRotation/nflRotation';
import type {
  Conference,
  Division,
  Matchup,
  MatchupKind,
  ScheduleInput,
  ScheduleTeam,
} from '../types';

const CONFERENCES: readonly Conference[] = ['AFC', 'NFC'];

function byPlace(input: ScheduleInput) {
  const place = new Map<string, ScheduleTeam[]>();
  for (const conference of CONFERENCES) {
    for (const division of DIVISIONS) {
      const teams = input.teams
        .filter((t) => t.conference === conference && t.division === division)
        .sort(
          (a, b) =>
            (input.divisionRank.get(a.id) ?? 9) - (input.divisionRank.get(b.id) ?? 9) ||
            a.id.localeCompare(b.id)
        );
      place.set(`${conference}:${division}`, teams);
    }
  }
  return (conference: Conference, division: Division) =>
    place.get(`${conference}:${division}`) ?? [];
}

// Every game of a season by the NFL formula: 6 division, 4 intra-conference
// rotation, 4 inter-conference rotation, 2 same-place and 1 seventeenth game per team.
export function nflOpponents(input: ScheduleInput): Matchup[] {
  const rotation = nflRotation(input.year);
  const teamsOf = byPlace(input);
  const games: Matchup[] = [];
  const add = (home: ScheduleTeam, away: ScheduleTeam, kind: MatchupKind) =>
    games.push({ homeTeamId: home.id, awayTeamId: away.id, kind });
  // Two divisions meet in full: each team hosts two of the four, by place parity.
  const fourByFour = (a: ScheduleTeam[], b: ScheduleTeam[], kind: MatchupKind) =>
    a.forEach((x, i) =>
      b.forEach((y, j) => ((i + j + input.year) % 2 === 0 ? add(x, y, kind) : add(y, x, kind)))
    );

  for (const conference of CONFERENCES) {
    for (const division of DIVISIONS) {
      const own = teamsOf(conference, division);
      own.forEach((a, i) =>
        own.slice(i + 1).forEach((b) => (add(a, b, 'division'), add(b, a, 'division')))
      );
    }
    const done = new Set<Division>();
    for (const division of DIVISIONS) {
      const partner = rotation.intraPartner(division);
      if (done.has(partner)) continue;
      done.add(division);
      fourByFour(teamsOf(conference, division), teamsOf(conference, partner), 'intra');
    }
    // Same place against the two divisions outside the intra pair: a 4-cycle where each hosts one.
    const [x, y] = [DIVISIONS[0]!, rotation.intraPartner(DIVISIONS[0]!)];
    const [u, v] = DIVISIONS.filter((d) => d !== x && d !== y) as [Division, Division];
    const cycle = input.year % 2 === 0 ? [x, u, y, v] : [x, v, y, u];
    for (let place = 0; place < 4; place++) {
      cycle.forEach((division, k) => {
        const host = teamsOf(conference, division)[place];
        const guest = teamsOf(conference, cycle[(k + 1) % 4]!)[place];
        if (host && guest) add(host, guest, 'samePlace');
      });
    }
  }
  for (const division of DIVISIONS) {
    fourByFour(
      teamsOf('AFC', division),
      teamsOf('NFC', rotation.interOpponent(division, 'AFC')),
      'inter'
    );
    const afc = teamsOf('AFC', division);
    const nfc = teamsOf('NFC', rotation.seventeenthOpponent(division, 'AFC'));
    afc.forEach((team, place) => {
      const other = nfc[place];
      if (!other) return;
      if (rotation.afcHostsSeventeenth) add(team, other, 'seventeenth');
      else add(other, team, 'seventeenth');
    });
  }
  return games;
}
