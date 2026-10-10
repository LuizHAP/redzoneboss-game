export type WeekCardBadgeTone = 'primary' | 'live' | 'muted';

export interface WeekCardHeaderProps {
  title: string;
  subtitle: string;
  badge: { label: string; tone: WeekCardBadgeTone };
}
