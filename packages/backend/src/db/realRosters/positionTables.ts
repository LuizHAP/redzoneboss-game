import type { BaseDefense, GamePosition } from './types';

export type Pending = GamePosition | 'T' | 'G' | 'S';

export const IGNORED_SLOTS = new Set(['KR', 'PR', 'H']);

export const SAME_SLOT: Record<string, GamePosition> = {
  QB: 'QB',
  RB: 'RB',
  FB: 'FB',
  WR: 'WR',
  TE: 'TE',
  LT: 'LT',
  LG: 'LG',
  C: 'C',
  RG: 'RG',
  RT: 'RT',
  PK: 'K',
  K: 'K',
  P: 'P',
  LS: 'LS',
  LCB: 'CB',
  RCB: 'CB',
  NB: 'CB',
  CB: 'CB',
  FS: 'FS',
  SS: 'SS',
  NT: 'NT',
  DT: 'DT',
  MLB: 'MLB',
};

// The game always lines up a 4-3, so a 3-4 team's edge rushers play DE and its ends play DT.
export const FRONT: Record<BaseDefense, Record<string, GamePosition>> = {
  '4-3': {
    LDE: 'DE',
    RDE: 'DE',
    LDT: 'DT',
    RDT: 'DT',
    WLB: 'OLB',
    SLB: 'OLB',
    LILB: 'MLB',
    RILB: 'OLB',
  },
  '3-4': {
    WLB: 'DE',
    SLB: 'DE',
    LDE: 'DT',
    RDE: 'DT',
    LDT: 'DT',
    RDT: 'DT',
    LILB: 'MLB',
    RILB: 'OLB',
  },
};

export const ROSTER_FRONT: Record<BaseDefense, Record<string, GamePosition>> = {
  '4-3': { DE: 'DE', OLB: 'OLB', ILB: 'OLB', LB: 'OLB', DL: 'DT' },
  '3-4': { DE: 'DT', OLB: 'DE', ILB: 'OLB', LB: 'OLB', DL: 'DT' },
};

export const ROSTER_GENERIC: Record<string, Pending> = {
  T: 'T',
  G: 'G',
  OL: 'G',
  S: 'S',
  DB: 'CB',
};

export const SIDES: Record<'T' | 'G' | 'S', [GamePosition, GamePosition]> = {
  T: ['LT', 'RT'],
  G: ['LG', 'RG'],
  S: ['FS', 'SS'],
};
