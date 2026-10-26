export type WeekCardBadgeTone = 'primary' | 'live' | 'muted' | 'out';

export interface WeekCardHeaderProps {
  title: string;
  subtitle: string;
  badge: { label: string; tone: WeekCardBadgeTone };
}
