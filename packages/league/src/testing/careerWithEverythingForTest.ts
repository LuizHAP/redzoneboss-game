import { randomBytes } from 'node:crypto';

import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { rowsForTest } from './rowsForTest';
import { endCareer } from '../services/career/endCareer';
import { startCareer } from '../services/career/startCareer';
import type { ActiveCareer } from '../services/career/types';

export interface CareerWithEverything extends ActiveCareer {
  rookieId: string;
}

interface Written {
  id: string;
  userId: string;
  teamId: string;
  seasonId: string;
}

// One row in every table a career owns, written with SQL so the fixture does not follow the
// code under test.
async function fill(db: Database, career: Written): Promise<string> {
  const { id, userId, teamId, seasonId } = career;
  const rookieId = `rookie-${id}`;
  const [gameA, gameB] = await rowsForTest<{ id: string; home: string }>(
    db,
    sql`select id, home_team_id as home from games where season_id = ${seasonId} and week = 1 order by id limit 2`
  );
  const [league] = await rowsForTest<{ id: string }>(
    db,
    sql`select id from players where career_id is null order by id limit 1`
  );
  const g1 = gameA!.id;
  const g2 = gameB!.id;
  const player = league!.id;
  await db.execute(sql`update games set status = 'completed', home_score = 24 where id = ${g1}`);
  await db.execute(sql`
    insert into plays (id, game_id, quarter, time, down, distance, yard_line, play_type, result, description, team_id)
    values (${`play-${id}`}, ${g1}, 1, '14:30', 1, 10, 25, 'run', 'gain', 'run up the middle', ${gameA!.home})`);
  await db.execute(
    sql`insert into team_game_stats (id, game_id, team_id) values (${`tgs-${id}`}, ${g1}, ${gameA!.home})`
  );
  await db.execute(
    sql`insert into live_games (game_id, snap, situation) values (${g2}, 1, '{}'::jsonb)`
  );
  await db.execute(sql`
    insert into decided_plays (game_id, ordinal, elapsed_start, row, home_score, away_score, quarter, time_remaining)
    values (${g2}, 0, 0, '{}'::jsonb, 0, 0, 1, 900)`);
  await db.execute(sql`
    insert into career_game_points (id, career_id, user_id, season_id, team_id, game_id, season_week, playoff, base, bonus, multiplier, rating_gap, points)
    values (${`pts-${id}`}, ${id}, ${userId}, ${seasonId}, ${teamId}, ${g1}, 1, false, 10, 0, 1, 0, 10)`);
  await db.execute(sql`
    insert into career_job_standings (id, career_id, season_id, team_id, game_id, week, owner, fans, locker_room, owner_delta, fans_delta, locker_room_delta, job_score)
    values (${`stand-${id}`}, ${id}, ${seasonId}, ${teamId}, ${g1}, 1, 60, 60, 60, 0, 0, 0, 60)`);
  await db.execute(sql`
    insert into career_season_goals (career_id, season_id, team_id, goal, strength_rank, expected_win_rate)
    values (${id}, ${seasonId}, ${teamId}, 'playoffs', 10, 0.5)`);
  await db.execute(sql`
    insert into career_dismissals (id, career_id, season_id, team_id, week, reason, owner, fans, locker_room, job_score, resolved_at)
    values (${`dis-${id}`}, ${id}, ${seasonId}, ${teamId}, 1, 'losing_streak', 10, 10, 10, 10, now()::text)`);
  await db.execute(sql`
    insert into career_job_offers (id, dismissal_id, team_id, position, strength_rank, wins, losses, ties, goal)
    values (${`offer-${id}`}, ${`dis-${id}`}, 'team-buf', 1, 5, 4, 4, 0, 'rebuild')`);
  await db.execute(sql`
    insert into coach_firings (id, season_id, team_id, week, reason, wins, losses, ties, goal, owner, fans, locker_room, job_score)
    values (${`firing-${id}`}, ${seasonId}, 'team-buf', 18, 'job_score', 3, 14, 0, 'contend', 20, 20, 20, 20)`);
  await db.execute(sql`
    insert into career_employed_offers (id, career_id, season_id, team_id, strength_rank, own_strength_rank, wins, losses, ties, goal, job_score)
    values (${`employed-${id}`}, ${id}, ${seasonId}, 'team-buf', 5, 12, 3, 14, 0, 'contend', 60)`);
  await db.execute(sql`
    insert into career_press_questions (id, career_id, season_id, team_id, week, kind, facts, status)
    values (${`press-${id}`}, ${id}, ${seasonId}, ${teamId}, 2, 'after_win', '{}'::jsonb, 'answered')`);
  await db.execute(sql`
    insert into players (id, first_name, last_name, position, team_id, number, age, height, weight, college, overall_rating, salary, contract_years, career_id)
    values (${rookieId}, 'Rookie', 'Player', 'QB', ${teamId}, 9, 21, 75, 220, 'State', 60, 1000000, 4, ${id})`);
  await db.execute(sql`insert into player_attributes (player_id) values (${rookieId})`);
  await db.execute(sql`
    insert into career_players (career_id, player_id, team_id, status, salary, contract_years)
    values (${id}, ${rookieId}, ${teamId}, 'active', 1000000, 4)`);
  await db.execute(
    sql`insert into player_stats (player_id, season_id) values (${player}, ${seasonId})`
  );
  await db.execute(
    sql`insert into player_stats (player_id, season_id) values (${rookieId}, 'season-2026')`
  );
  await db.execute(sql`
    insert into career_trades (id, career_id, season_id, week, team_id, proposed_by, status)
    values (${`trade-${id}`}, ${id}, ${seasonId}, 1, 'team-buf', 'coach', 'accepted')`);
  await db.execute(sql`
    insert into career_trade_players (trade_id, player_id, from_team_id)
    values (${`trade-${id}`}, ${player}, ${teamId})`);
  await db.execute(sql`
    insert into drafts (id, career_id, season_id, total_picks) values (${`draft-${id}`}, ${id}, ${seasonId}, 1)`);
  await db.execute(sql`
    insert into draft_prospects (draft_id, id, first_name, last_name, position, age, height, weight, college, overall_rating, potential, range_low, range_high, rank)
    values (${`draft-${id}`}, ${`prospect-${id}`}, 'Draft', 'Prospect', 'WR', 21, 73, 200, 'State', 70, 'B', 60, 80, 1)`);
  await db.execute(sql`
    insert into draft_picks (draft_id, overall, round, pick_in_round, team_id)
    values (${`draft-${id}`}, 1, 1, 1, ${teamId})`);
  await db.execute(sql`
    insert into offseason_player_changes (season_id, player_id, age, rating_before, rating_after)
    values (${seasonId}, ${player}, 25, 70, 71)`);
  await db.execute(sql`
    insert into league_news (id, season_id, week, type, importance, title, body, dedupe_key)
    values (${`news-${id}`}, ${seasonId}, 1, 'result', 1, 'A result', 'Body', ${`news-${id}`})`);
  await db.execute(sql`
    insert into injuries (id, career_id, season_id, game_id, player_id, team_id, week, name, weeks_out, weeks_left, counted_week, starter)
    values (${`injury-${id}`}, ${id}, ${seasonId}, ${g1}, ${player}, ${gameA!.home}, 1, 'knee', 3, 3, 1, true)`);
  await db.execute(sql`
    insert into season_cards (id, user_id, career_id, season_id, username, year, wins, losses, ties, points_for, points_against, finish, city)
    values (${randomBytes(16).toString('base64url')}, ${userId}, ${id}, ${seasonId}, 'coach', 2026, 10, 7, 0, 300, 280, 'missed', 'Green Bay')`);
  return rookieId;
}

// An earlier ended career, then the active one, both with a row in every table they own.
export async function careerWithEverythingForTest(
  db: Database,
  userId: string,
  teamId = 'team-gb'
): Promise<{ active: CareerWithEverything; ended: CareerWithEverything }> {
  const first = await startCareer(db, userId, 'team-cin');
  const endedRookie = await fill(db, { ...first, userId, teamId: 'team-cin' });
  await endCareer(db, first.id);
  const second = await startCareer(db, userId, teamId);
  const activeRookie = await fill(db, { ...second, userId, teamId });
  return {
    ended: { ...first, rookieId: endedRookie },
    active: { ...second, rookieId: activeRookie },
  };
}
