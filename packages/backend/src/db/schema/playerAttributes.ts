import { sql } from 'drizzle-orm';
import { pgTable, text, integer } from 'drizzle-orm/pg-core';

import { players } from './players';

/**
 * Player attributes table - stores position-specific attributes
 * Attributes are rated 40-99 to match OVR scale
 */
export const playerAttributes = pgTable('player_attributes', {
  playerId: text('player_id')
    .primaryKey()
    .references(() => players.id, { onDelete: 'cascade' }),

  // Physical attributes (all positions)
  speed: integer('speed').notNull().default(50),
  strength: integer('strength').notNull().default(50),
  agility: integer('agility').notNull().default(50),
  stamina: integer('stamina').notNull().default(50),
  changeOfDirection: integer('change_of_direction').notNull().default(50), // COD - Madden attribute
  injury: integer('injury').notNull().default(50), // INJ - Injury/Durability

  // QB attributes
  armStrength: integer('arm_strength'),
  accuracy: integer('accuracy'),
  vision: integer('vision'),
  composure: integer('composure'),
  scrambling: integer('scrambling'),
  decisionMaking: integer('decision_making'),

  // RB/FB attributes
  power: integer('power'),
  elusiveness: integer('elusiveness'),
  catching: integer('catching'),
  rbPassBlocking: integer('rb_pass_blocking'),

  // WR/TE attributes
  routeRunning: integer('route_running'),
  release: integer('release'),
  yac: integer('yac'),
  jumpBall: integer('jump_ball'),

  // OL/TE attributes
  blocking: integer('blocking'),
  runBlocking: integer('run_blocking'),
  passBlocking: integer('pass_blocking'),

  // DL attributes
  passRush: integer('pass_rush'),
  runStop: integer('run_stop'),

  // LB attributes
  tackling: integer('tackling'),
  coverage: integer('coverage'),
  awareness: integer('awareness'),

  // DB attributes
  ballHawk: integer('ball_hawk'),
  press: integer('press'),

  // Special teams attributes
  kickPower: integer('kick_power'),
  kickAccuracy: integer('kick_accuracy'),
  clutch: integer('clutch'),
  hangTime: integer('hang_time'),

  createdAt: text('created_at')
    .notNull()
    .default(sql`now()::text`),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`now()::text`),
}).enableRLS();

export type PlayerAttributes = typeof playerAttributes.$inferSelect;
export type NewPlayerAttributes = typeof playerAttributes.$inferInsert;
