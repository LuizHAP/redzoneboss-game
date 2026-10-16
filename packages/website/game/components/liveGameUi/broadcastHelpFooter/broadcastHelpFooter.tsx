const KEYS = [
  ['ESC', 'Details'],
  ['Space', 'Play/Pause'],
  ['F', 'Fullscreen'],
] as const;

/** The keyboard shortcuts, one quiet line under the broadcast; the keys live in useGameKeyboardShortcuts. */
export function BroadcastHelpFooter() {
  return (
    <p className="hidden justify-center gap-4 text-xs text-broadcast-muted sm:flex">
      {KEYS.map(([key, action]) => (
        <span key={key}>
          <kbd className="rounded bg-broadcast-raised px-1.5 py-0.5 font-mono">{key}</kbd> {action}
        </span>
      ))}
    </p>
  );
}
