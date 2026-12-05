import { notFound } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import DemoPage, { metadata } from './page';

import { demoGate } from '@game/server/demo/demoGate';

vi.mock('@game/screens/demoScreen/demoScreen', () => ({ DemoScreen: () => null }));
vi.mock('@game/server/demo/demoGate', () => ({ demoGate: vi.fn() }));
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

describe('the demo page', () => {
  beforeEach(() => {
    vi.mocked(demoGate).mockReset().mockResolvedValue(true);
    vi.mocked(notFound).mockClear();
  });

  it('renders the demo screen with the two teams of the committed file, for a visitor with no session', async () => {
    const element = await DemoPage();

    expect(element.props.teams.homeTeam).toMatchObject({
      id: 'team-kc',
      name: 'Kansas City',
      abbreviation: 'KCY',
    });
    expect(element.props.teams.awayTeam).toMatchObject({
      id: 'team-phi',
      name: 'Philadelphia',
      abbreviation: 'PHL',
    });
    expect(element.props.teams.stadium.name).toBe('Heartland Field');
  });

  it('has a title and a description in Portuguese', () => {
    expect(metadata.title).toBe('Demo · Redzone Boss');
    expect(metadata.description).toEqual(expect.stringContaining('sem criar conta'));
    expect(metadata.openGraph?.title).toBe('Jogue a demo do Redzone Boss');
  });

  it('answers not found when the gate is closed, which is what a visitor or a player gets', async () => {
    vi.mocked(demoGate).mockResolvedValue(false);

    await expect(DemoPage()).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFound).toHaveBeenCalledTimes(1);
  });

  it('renders the demo for whoever the gate lets in, an admin while the flag is off included', async () => {
    const element = await DemoPage();

    expect(element.props.teams.homeTeam.id).toBe('team-kc');
    expect(notFound).not.toHaveBeenCalled();
    expect(demoGate).toHaveBeenCalledTimes(1);
  });
});
