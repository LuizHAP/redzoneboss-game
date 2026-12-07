export type PlayerPhotoSize = 'sm' | 'lg';

export interface PlayerPhotoProps {
  player: { firstName: string; lastName: string; number: number; photoUrl?: string | null };
  size?: PlayerPhotoSize;
  fallback?: 'number' | 'initials';
  className?: string;
}
