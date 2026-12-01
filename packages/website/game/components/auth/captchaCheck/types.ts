export interface CaptchaState {
  /** A site key is set, so the forms need a token before they send. */
  required: boolean;
  siteKey: string | null;
  /** Null until solved, and again after expiry, error or reset. */
  token: string | null;
  /** Changes on every reset, so the widget mounts again with a fresh check. */
  generation: number;
  onToken: (token: string) => void;
  onExpire: () => void;
  /** Called after every answer from Supabase: a token works once. */
  reset: () => void;
}

export interface CaptchaCheckProps {
  captcha: CaptchaState;
}
