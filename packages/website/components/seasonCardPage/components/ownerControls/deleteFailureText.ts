import type { ActionFailure } from '@game/server/actions/types';

const TEXTS: Partial<Record<ActionFailure['error'], string>> = {
  not_allowed: 'Este card não é seu.',
  not_signed_in: 'Entre na sua conta para apagar o card.',
  invalid_input: 'Este card não existe.',
};

export function deleteFailureText(failure: ActionFailure): string {
  return TEXTS[failure.error] ?? 'O card não foi apagado.';
}
