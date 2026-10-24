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
