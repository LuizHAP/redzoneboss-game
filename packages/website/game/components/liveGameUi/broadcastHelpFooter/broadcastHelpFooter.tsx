/**
 * Broadcast Help Footer
 *
 * Static ESC hint banner plus the keyboard-shortcut legend. Purely
 * informational — the shortcuts themselves live in useGameKeyboardShortcuts.
 */

export function BroadcastHelpFooter() {
  return (
    <>
      {/* Info Banner */}
      <div className="text-center p-6 border border-primary/20 rounded-lg bg-gradient-to-r from-primary/5 to-accent/5">
        <p className="text-muted-foreground">
          Press <kbd className="px-2 py-1 bg-black/40 rounded text-primary font-mono">ESC</kbd> to
          view detailed stats, play-by-play, and make tactical decisions
        </p>
      </div>

      {/* Keyboard Shortcuts Help */}
      <div className="text-center text-xs text-muted-foreground space-x-4 py-4 hidden sm:block">
        <span>
          <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">ESC</kbd> Details
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">Space</kbd> Play/Pause
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">N</kbd> Next Play
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">F</kbd> Fullscreen
        </span>
        <span>
          <kbd className="px-1.5 py-0.5 bg-black/40 rounded font-mono">M</kbd> Mute
        </span>
      </div>
    </>
  );
}
