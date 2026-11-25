import { describe, expect, it } from 'vitest';

import { exitCodeOf, formatShipReport } from './formatShipReport';
import type { ShipReport, Stop } from './types';

const published: ShipReport = {
  pullRequest: 123,
  mergeCommit: 'abc1234def5678',
  outcome: {
    kind: 'published',
    commit: 'abc1234',
    url: 'https://redzone-xxxx.vercel.app',
    version: 'v1.5.0',
  },
  resumed: false,
  warnings: [],
};

const stop: Stop = {
  step: 'Supabase check',
  reason: 'Supabase Preview on abc1234 finished as failure.',
  next: 'See docs/DATABASE_MIGRATIONS.md.',
};

const stopped: ShipReport = {
  pullRequest: 123,
  mergeCommit: 'abc1234def5678',
  outcome: { kind: 'stopped', stop },
  resumed: false,
  warnings: [],
};

describe('formatShipReport', () => {
  it('prints the Shipped layout with 7-character SHAs', () => {
    expect(formatShipReport(published)).toBe(
      [
        'Shipped.',
        '  Pull request  #123',
        '  Merge commit  abc1234',
        '  Published     abc1234',
        '  Version       v1.5.0',
        '  Deploy        https://redzone-xxxx.vercel.app',
      ].join('\n')
    );
  });

  it('leaves the Version row out when the release step printed none', () => {
    const report: ShipReport = {
      ...published,
      outcome: {
        ...(published.outcome as { kind: 'published'; commit: string; url: string }),
        version: undefined,
      },
    };
    expect(formatShipReport(report)).not.toContain('Version');
  });

  it('prints the Stopped layout', () => {
    expect(formatShipReport(stopped)).toBe(
      [
        'Stopped at: Supabase check',
        '  Pull request  #123',
        '  Merge commit  abc1234',
        '  Why           Supabase Preview on abc1234 finished as failure.',
        '  Next          See docs/DATABASE_MIGRATIONS.md.',
      ].join('\n')
    );
  });

  it('says not merged before the merge', () => {
    const report = { ...stopped, mergeCommit: 'not merged' };
    expect(formatShipReport(report)).toContain('  Merge commit  not merged');
  });

  it('puts warnings above the report', () => {
    const report = {
      ...published,
      warnings: ['Warning: could not delete the remote branch x: no'],
    };
    expect(formatShipReport(report).split('\n')[0]).toBe(
      'Warning: could not delete the remote branch x: no'
    );
  });

  it('indents the lines of a multi-line reason', () => {
    const report: ShipReport = {
      ...stopped,
      outcome: { kind: 'stopped', stop: { ...stop, reason: 'one\ntwo' } },
    };
    expect(formatShipReport(report)).toContain('  Why           one\n                two');
  });
});

describe('exitCodeOf', () => {
  it('is 0 when published and 1 when stopped', () => {
    expect(exitCodeOf(published)).toBe(0);
    expect(exitCodeOf(stopped)).toBe(1);
  });
});
