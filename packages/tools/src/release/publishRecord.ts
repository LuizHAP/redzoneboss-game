import { FIXES_AND_IMPROVEMENTS } from '@endzone/shared/constants/releaseNotes';
import type { HomeHighlight } from '@endzone/shared/types/releaseNotes';
import { formatReleaseBody } from '@endzone/shared/utils/formatReleaseBody';

import type { NotRecordedStep, PlayerItems, ReleaseDeps, ReleaseRecord } from './types';

export class PublishStop extends Error {
  constructor(
    readonly step: NotRecordedStep,
    message: string,
    readonly localTagKept?: string
  ) {
    super(message);
  }
}

export type PublishResult =
  | { kind: 'recorded'; releaseUrl: string; completed: boolean }
  | { kind: 'alreadyReleased'; releaseUrl: string };

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const short = (sha: string) => sha.slice(0, 7);

async function attempt<T>(step: NotRecordedStep, run: () => Promise<T>, kept?: string): Promise<T> {
  try {
    return await run();
  } catch (error) {
    throw new PublishStop(step, message(error), kept);
  }
}

function collision(record: ReleaseRecord, remoteCommit: string, kept?: string): PublishStop {
  return new PublishStop(
    'collision',
    `${record.tag} exists on GitHub at ${short(remoteCommit)}, not ${short(record.commit)}. Nothing was changed.`,
    kept
  );
}

function bodyOf(
  record: ReleaseRecord,
  items: PlayerItems,
  repository: string,
  address: string | undefined,
  now: number,
  homeHighlights: HomeHighlight[]
): string {
  const deployedAt = new Date(record.deployedAt ?? now).toISOString().replace(/\.\d{3}Z$/, 'Z');
  return formatReleaseBody({
    version: record.tag.slice(1),
    tag: record.tag,
    previousTag: record.previous?.name,
    deployedAt,
    commit: record.commit,
    repository,
    address,
    changes: record.changes.map(({ number, sha, title }) => ({
      number,
      shortSha: short(sha),
      title,
    })),
    earlierHistoryNotCovered: record.previous === undefined,
    playerItems: [...items.titles, ...(items.fixes ? [FIXES_AND_IMPROVEMENTS] : [])],
    homeHighlights,
  });
}

export async function publishRecord(
  deps: ReleaseDeps,
  record: ReleaseRecord,
  items: PlayerItems,
  address: string | undefined,
  homeHighlights: HomeHighlight[] = []
): Promise<PublishResult> {
  const { tag, commit } = record;
  const repository = await attempt('release', () => deps.github.repository());
  const remote = await attempt('tags', () => deps.git.remoteTagCommits());
  const onGithub = remote.get(tag);
  if (onGithub !== undefined && onGithub !== commit) throw collision(record, onGithub);

  let madeTag = false;
  if (!record.tagExists) {
    deps.log(`Release: tagging ${short(commit)} as ${tag}`);
    await attempt('tag', () => deps.git.createTag(tag, commit, `Release ${tag}`));
    madeTag = true;
  }
  if (onGithub === undefined) {
    try {
      await deps.git.pushTag(tag);
    } catch (error) {
      const now = await deps.git.remoteTagCommits().catch(() => new Map<string, string>());
      const other = now.get(tag);
      if (other !== undefined && other !== commit) {
        throw collision(record, other, madeTag ? tag : undefined);
      }
      throw new PublishStop('push', message(error));
    }
  }

  const existing = record.tagExists
    ? await attempt('release', () => deps.github.readRelease(tag))
    : undefined;
  if (existing !== undefined) {
    return onGithub === undefined
      ? { kind: 'recorded', releaseUrl: existing.url, completed: true }
      : { kind: 'alreadyReleased', releaseUrl: existing.url };
  }
  deps.log('Release: creating the GitHub Release');
  const releaseUrl = await attempt('release', () =>
    deps.github.createRelease(
      tag,
      bodyOf(record, items, repository, address, deps.clock.now(), homeHighlights)
    )
  );
  return { kind: 'recorded', releaseUrl, completed: record.tagExists };
}
