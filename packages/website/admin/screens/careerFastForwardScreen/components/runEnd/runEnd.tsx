import type { RunEndProps } from './types';

import { StateChip } from '@admin/components/stateChip/stateChip';

// Rendered inside the buttons' row: the chip sits next to them, the message takes a line below.
export function RunEnd({ kind, message }: RunEndProps) {
  if (kind === 'failed') {
    return (
      <>
        <StateChip tone="neutral">Parado</StateChip>
        <p role="alert" className="basis-full text-sm leading-normal text-[#fca5a5]">
          {message}
        </p>
      </>
    );
  }
  return (
    <>
      <StateChip tone="good">Chegou ao alvo</StateChip>
      <p role="status" className="basis-full text-sm leading-normal text-[#e8dede]">
        {message}
      </p>
    </>
  );
}
