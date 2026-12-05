import { trackEvent } from '@/lib/analytics/trackEvent';

export function sendDemoStarted(): void {
  trackEvent('demo_started');
}

export function sendDemoFinished(result: {
  homeScore: number;
  awayScore: number;
  how: 'played' | 'simulated';
}): void {
  trackEvent('demo_finished', {
    home_score: result.homeScore,
    away_score: result.awayScore,
    how: result.how,
  });
}

export function sendDemoSignupClicked(): void {
  trackEvent('demo_signup_clicked', undefined, { sendInstantly: true });
}
