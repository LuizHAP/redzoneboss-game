export interface SiteSectionProps {
  id?: string;
  width?: 'wide' | 'faq' | 'narrow';
  bordered?: boolean;
  className?: string;
  innerClassName?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}
