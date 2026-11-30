export interface AdminSidebarProps {
  /** Invites that still count */
  inviteCount: number;
  /** Ideas waiting for approval */
  ideaCount: number;
  admin: { name: string | null; email: string };
}
