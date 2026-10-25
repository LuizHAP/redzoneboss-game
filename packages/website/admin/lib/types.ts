/** What confirming does with a pasted email. */
export type PastedEmailKind = 'new' | 'invited' | 'revoked' | 'invalid';

export interface PastedEmail {
  email: string;
  kind: PastedEmailKind;
}

export interface PastedReview {
  emails: PastedEmail[];
  /** More distinct entries than one batch takes */
  tooMany: boolean;
}

/** The invites already stored, by email: whether each still counts or was revoked. */
export type KnownInvites = ReadonlyMap<string, 'active' | 'revoked'>;

export type WelcomeState =
  | 'sending'
  | 'sent'
  | 'delayed'
  | 'delivered'
  | 'bounced'
  | 'complained'
  | 'failed';

/** One invite as the panel shows it. Dates are ISO strings. */
export interface InviteRow {
  email: string;
  invitedAt: string;
  /** The inviting admin's name or email; null for an invite made outside the panel */
  invitedBy: string | null;
  revokedAt: string | null;
  /** The latest welcome email; null when none was sent from the panel */
  welcome: { status: WelcomeState; sentAt: string; error: string | null } | null;
  hasAccount: boolean;
  franchise: string | null;
  gamesPlayed: number;
  lastGameAt: string | null;
  lastAccessAt: string | null;
}

/** One feature flag as the flags page shows it. */
export interface FeatureFlagRow {
  key: string;
  enabled: boolean;
  /** ISO date of the last change */
  updatedAt: string;
  /** For a sign-in provider's flag: whether the provider is connected in Supabase */
  connected?: boolean;
}

/** How the flags page names a flag, and what it asks before turning it off. */
export interface FlagLabel {
  title: string;
  description: string;
  confirmOff?: { question: string; action: string };
}
