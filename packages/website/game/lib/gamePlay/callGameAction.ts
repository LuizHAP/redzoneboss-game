import { unstable_isUnrecognizedActionError } from 'next/navigation';

const RELOADED_FOR_DEPLOY = 'game:reloaded-for-deploy';

function reloadedBefore(): boolean {
  try {
    return window.sessionStorage.getItem(RELOADED_FOR_DEPLOY) !== null;
  } catch {
    return false;
  }
}

function rememberReload(reloaded: boolean): void {
  try {
    if (reloaded) window.sessionStorage.setItem(RELOADED_FOR_DEPLOY, '1');
    else window.sessionStorage.removeItem(RELOADED_FOR_DEPLOY);
  } catch {
    // Without storage a second failure reloads again, as the first did.
  }
}

/**
 * Calls one of the game's Server Actions. A page loaded before a deploy names actions the new
 * server no longer has: the page reloads once and the game reopens from its saved situation.
 * A reload that meets the same error again surfaces it instead of looping.
 */
export async function callGameAction<Result>(call: () => Promise<Result>): Promise<Result> {
  try {
    const result = await call();
    rememberReload(false);
    return result;
  } catch (error) {
    if (!unstable_isUnrecognizedActionError(error) || reloadedBefore()) throw error;
    rememberReload(true);
    window.location.reload();
    return new Promise<Result>(() => {});
  }
}
