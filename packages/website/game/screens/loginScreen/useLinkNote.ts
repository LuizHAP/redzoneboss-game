import { useSyncExternalStore } from 'react';

import type { LinkNote } from './types';

import { authErrorText } from '@game/lib/authErrors/authErrorText';

// Supabase may put a link's error in the fragment, which only the browser sees; the server
// renders without it.
function readFragment(): string {
  return window.location.hash;
}

function noFragment(): string {
  return '';
}

function ignoreChanges(): () => void {
  return () => undefined;
}

/** What the sign-in screen says about the email link the player arrived from. */
export function useLinkNote(searchParams: URLSearchParams): LinkNote {
  const fragment = useSyncExternalStore(ignoreChanges, readFragment, noFragment);
  const fragmentCode = new URLSearchParams(fragment.replace(/^#/, '')).get('error_code');
  const code = searchParams.get('linkError') ?? fragmentCode;
  return {
    emailConfirmed: searchParams.get('emailConfirmed') === '1',
    error: code === null ? null : authErrorText({ code }),
  };
}
