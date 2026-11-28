import { describe, expect, it } from 'vitest';

import { splitTitleByPlayers } from './splitTitleByPlayers';

const a = { id: 'a', name: 'Marcus Hill' };
const b = { id: 'b', name: 'Dan Lowe' };

describe('splitting a headline by the players it names', () => {
  it('gives text, player, text for one name', () => {
    expect(splitTitleByPlayers('Packers sign Marcus Hill today', [a])).toEqual([
      { kind: 'text', text: 'Packers sign ' },
      { kind: 'player', text: 'Marcus Hill', playerId: 'a' },
      { kind: 'text', text: ' today' },
    ]);
  });

  it('finds two names in order', () => {
    expect(splitTitleByPlayers('Chiefs get Marcus Hill, Packers get Dan Lowe', [a, b])).toEqual([
      { kind: 'text', text: 'Chiefs get ' },
      { kind: 'player', text: 'Marcus Hill', playerId: 'a' },
      { kind: 'text', text: ', Packers get ' },
      { kind: 'player', text: 'Dan Lowe', playerId: 'b' },
    ]);
  });

  it('gives each of two players with one name its own occurrence', () => {
    const twin = { id: 'c', name: 'Dan Lowe' };
    expect(splitTitleByPlayers('X get Dan Lowe, Y get Dan Lowe', [b, twin])).toEqual([
      { kind: 'text', text: 'X get ' },
      { kind: 'player', text: 'Dan Lowe', playerId: 'b' },
      { kind: 'text', text: ', Y get ' },
      { kind: 'player', text: 'Dan Lowe', playerId: 'c' },
    ]);
  });

  it('skips a player whose name is not in the title and links the next', () => {
    expect(splitTitleByPlayers('Packers sign Dan Lowe', [a, b])).toEqual([
      { kind: 'text', text: 'Packers sign ' },
      { kind: 'player', text: 'Dan Lowe', playerId: 'b' },
    ]);
  });

  it('makes the whole title a link to the first player when no name is found', () => {
    expect(splitTitleByPlayers('J. Hill signs', [a, b])).toEqual([
      { kind: 'player', text: 'J. Hill signs', playerId: 'a' },
    ]);
  });

  it('gives one text segment with no players', () => {
    expect(splitTitleByPlayers('A title', [])).toEqual([{ kind: 'text', text: 'A title' }]);
  });
});
