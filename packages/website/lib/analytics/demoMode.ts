const LET_THROUGH = new Set(['$pageview', 'demo_started', 'demo_finished', 'demo_signup_clicked']);

// Module state, not React state: trackEvent is a plain function the live screen calls from six
// files, and the demo screen is the only thing that turns this on.
let inDemo = false;

/** Silences the live screen's events until the returned function is called. */
export function enterDemoMode(): () => void {
  inDemo = true;
  return () => {
    inDemo = false;
  };
}

export function isSilencedByDemo(event: string): boolean {
  return inDemo && !LET_THROUGH.has(event);
}
