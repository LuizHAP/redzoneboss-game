import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { IdeaQuotaNotice } from './ideaQuotaNotice';

describe('IdeaQuotaNotice', () => {
  it('says when the next idea can be sent', () => {
    render(<IdeaQuotaNotice nextSlotAt="2026-12-01T15:00:00.000Z" />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Você já enviou 3 ideias nos últimos 7 dias. Você poderá enviar outra em 01/12.'
    );
  });
});
