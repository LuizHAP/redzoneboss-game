import type { ChipTone } from '@admin/components/stateChip/types';
import type { PastedEmailKind } from '@admin/lib/types';

interface ReviewKind {
  /** On each pasted email's row */
  label: string;
  /** In the counts above the list, for one and for more */
  one: string;
  many: string;
  tone: ChipTone;
}

export const REVIEW_KINDS: Record<PastedEmailKind, ReviewKind> = {
  new: { label: 'Novo', one: 'novo', many: 'novos', tone: 'good' },
  revoked: {
    label: 'Volta a ter acesso',
    one: 'volta a ter acesso',
    many: 'voltam a ter acesso',
    tone: 'info',
  },
  invited: { label: 'Já convidado', one: 'já convidado', many: 'já convidados', tone: 'neutral' },
  invalid: { label: 'Email inválido', one: 'inválido', many: 'inválidos', tone: 'bad' },
};
