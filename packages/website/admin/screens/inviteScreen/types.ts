export interface InviteScreenProps {
  /** Every stored invite's email and whether it still counts, to review a paste instantly */
  known: [string, 'active' | 'revoked'][];
}
