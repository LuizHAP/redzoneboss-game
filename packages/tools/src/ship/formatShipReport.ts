import { shortSha } from './shortSha';
import type { ShipReport } from './types';

const LABEL_WIDTH = 14;

function row(label: string, value: string): string {
  const [first = '', ...rest] = value.split('\n');
  const indent = ' '.repeat(2 + LABEL_WIDTH);
  return [`  ${label.padEnd(LABEL_WIDTH)}${first}`, ...rest.map((line) => indent + line)].join(
    '\n'
  );
}

export function formatShipReport(report: ShipReport): string {
  const mergeCommit = /^[0-9a-f]{7,40}$/.test(report.mergeCommit)
    ? shortSha(report.mergeCommit)
    : report.mergeCommit;
  const common = [row('Pull request', `#${report.pullRequest}`), row('Merge commit', mergeCommit)];
  const { outcome } = report;
  const body =
    outcome.kind === 'published'
      ? [
          'Shipped.',
          ...common,
          row('Published', outcome.commit),
          ...(outcome.version === undefined ? [] : [row('Version', outcome.version)]),
          row('Deploy', outcome.url),
        ]
      : [
          `Stopped at: ${outcome.stop.step}`,
          ...common,
          row('Why', outcome.stop.reason),
          row('Next', outcome.stop.next),
        ];
  return [...report.warnings, ...body].join('\n');
}

export function exitCodeOf(report: ShipReport): number {
  return report.outcome.kind === 'published' ? 0 : 1;
}
