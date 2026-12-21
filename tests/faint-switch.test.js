import { it, expect } from 'vitest';
import { applyFx } from '../src/game/playback.js';

it('muestra al Pokémon que entra aunque el estado final del turno lo marque debilitado', () => {
  const D = {
    turn: 1,
    me: { species: 'Pikachu', hp: 100, max: 100, fainted: false, active: true, boosts: {}, volatiles: {} },
    foe: { species: 'Gengar', hp: 100, max: 100, fainted: false, active: true, boosts: {}, volatiles: {} },
    fb: {},
  };
  const look = (side, species) => side === 'me' && species === 'Charizard'
    ? { species: 'Charizard', hp: 0, max: 297, fainted: true, active: true, types: ['Fire', 'Flying'] }
    : {};
  applyFx(D, ['switch', 'p1a: Charizard', 'Charizard, L50', '297/297'], look);
  expect(D.me.species).toBe('Charizard');
  expect(D.me.hp).toBe(297);
  expect(D.me.fainted).toBe(false);
  applyFx(D, ['-damage', 'p1a: Charizard', '0 fnt'], look);
  expect(D.me.hp).toBe(0);
  expect(D.me.fainted).toBe(false);
  applyFx(D, ['faint', 'p1a: Charizard'], look);
  expect(D.me.fainted).toBe(true);
});
