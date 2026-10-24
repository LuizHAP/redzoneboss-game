export interface AdminSidebarProps {
  /** Invites that still count */
  inviteCount: number;
  admin: { name: string | null; email: string };
}
