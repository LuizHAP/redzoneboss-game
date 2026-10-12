import { describe, expect, it } from 'vitest';

import { teamCityLine, teamFullName, teamResultName } from './teamNames';

const packers = { city: 'Green Bay', name: 'Packers' };
const greenBay = { city: 'Green Bay', name: 'Green Bay' };
const patriots = { city: 'New England', name: 'Patriots' };
const newEngland = { city: 'New England', name: 'New England' };
const newJersey = { city: 'New Jersey', name: 'New Jersey' };

describe('teamFullName', () => {
  it('joins the city and the nickname of a real team', () => {
    expect(teamFullName(packers)).toBe('Green Bay Packers');
    expect(teamFullName(patriots)).toBe('New England Patriots');
  });

  it('shows a city-only team once', () => {
    expect(teamFullName(greenBay)).toBe('Green Bay');
    expect(teamFullName(newEngland)).toBe('New England');
    expect(teamFullName(newJersey)).toBe('New Jersey');
  });
});

describe('teamCityLine', () => {
  it('gives the city line of a real team', () => {
    expect(teamCityLine(packers)).toBe('Green Bay');
  });

  it('drops the line that would repeat a city-only team', () => {
    expect(teamCityLine(greenBay)).toBeNull();
    expect(teamCityLine(newJersey)).toBeNull();
  });
});

describe('teamResultName', () => {
  it('names a real team by its nickname with "the"', () => {
    expect(teamResultName(packers)).toBe('the Packers');
  });

  it('names a city-only team by its city', () => {
    expect(teamResultName(greenBay)).toBe('Green Bay');
    expect(teamResultName(newEngland)).toBe('New England');
  });
});
