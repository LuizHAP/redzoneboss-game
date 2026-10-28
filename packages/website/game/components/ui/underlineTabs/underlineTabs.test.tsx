import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { UnderlineTabsList, UnderlineTabsTrigger } from './underlineTabs';

import { Tabs, TabsContent } from '@game/components/ui/tabs/tabs';

describe('UnderlineTabs', () => {
  it('switches panels as tabs and marks the active one', async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="a">
        <UnderlineTabsList>
          <UnderlineTabsTrigger value="a">Active</UnderlineTabsTrigger>
          <UnderlineTabsTrigger value="b">Inactive</UnderlineTabsTrigger>
        </UnderlineTabsList>
        <TabsContent value="a">First</TabsContent>
        <TabsContent value="b">Second</TabsContent>
      </Tabs>
    );

    expect(screen.getByRole('tab', { name: 'Active' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Inactive' }));

    expect(screen.getByRole('tab', { name: 'Inactive' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Second')).toBeInTheDocument();
  });
});
