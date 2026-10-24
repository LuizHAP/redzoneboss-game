import type { ChipTone, StateChipProps } from './types';

const TONES: Record<ChipTone, string> = {
  good: 'bg-[#0f2e22] text-[#6ee7b7]',
  pending: 'bg-[#3a2a06] text-[#fcd34d]',
  neutral: 'bg-[#241414] text-admin-muted',
  info: 'bg-[#0f2338] text-[#93c5fd]',
  bad: 'bg-[#3a1010] text-[#fca5a5]',
};

export function StateChip({ tone, children, title }: StateChipProps) {
  return (
    <span
      title={title}
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
