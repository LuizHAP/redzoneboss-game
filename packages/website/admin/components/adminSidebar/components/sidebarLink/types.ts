import type { LucideIcon } from 'lucide-react';

export interface SidebarLinkProps {
  href: string;
  label: string;
  icon: LucideIcon;
  current: boolean;
  count?: number;
}
