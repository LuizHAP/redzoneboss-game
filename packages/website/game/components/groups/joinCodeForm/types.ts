export interface JoinCodeFormProps {
  initialCode: string;
  lockedMinutes: number | null;
  via: 'code' | 'link';
}
