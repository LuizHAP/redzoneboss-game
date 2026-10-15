const STORAGE_KEY = 'redzone.liveField';
const HIDDEN = 'hidden';

// Private windows and blocked site data throw on storage access; the field then shows.
export function readShowLiveField(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== HIDDEN;
  } catch {
    return true;
  }
}

export function saveShowLiveField(show: boolean): void {
  try {
    if (show) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, HIDDEN);
  } catch {
    // The choice still holds for the game in progress.
  }
}
