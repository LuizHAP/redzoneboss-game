import Link from 'next/link';

import type { AuthorChoiceProps } from './types';

import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

const CHOICE = 'flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]';

export function AuthorChoice({
  showUsername,
  onChange,
  username,
  usernameChosen,
}: AuthorChoiceProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-[13px] font-semibold">{ideaMessages.authorGroup}</legend>
      <div className="flex flex-col gap-1">
        <label className={CHOICE}>
          <input
            type="radio"
            name="author"
            className="h-5 w-5 accent-primary"
            checked={showUsername}
            onChange={() => onChange(true)}
          />
          <span>
            {ideaMessages.showUsername} ({username})
          </span>
        </label>
        <label className={CHOICE}>
          <input
            type="radio"
            name="author"
            className="h-5 w-5 accent-primary"
            checked={!showUsername}
            onChange={() => onChange(false)}
          />
          <span>{ideaMessages.anonymous}</span>
        </label>
      </div>
      {!usernameChosen && (
        <div className="mt-2">
          <p className="rounded-lg border border-amber-600 bg-amber-600/10 px-3.5 py-3 text-sm leading-snug dark:border-amber-400 dark:bg-amber-400/10">
            {ideaMessages.usernameNotChosen}
          </p>
          <Link
            href={loginWithReturnUrl(gamePaths.ideasNew, gamePaths.username)}
            className="inline-flex min-h-11 items-center text-sm font-bold text-primary"
          >
            {ideaMessages.chooseUsername}
          </Link>
        </div>
      )}
    </fieldset>
  );
}
