import { describe, it, expect } from 'vitest';
import { createBattle, moveVisual } from '../src/engine/index.js';
import { SHOWDOWN_ANIMATED_MOVE_IDS } from '../src/engine/showdown-renderer.js';

describe('modo saco de boxeo para animaciones', () => {
  const practiceBattle = () => createBattle({
    playerTeam: [{
      species: 'Pikachu', level: 50, ability: 'Static', nature: 'Jolly',
      moves: ['Tackle'],
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      evs: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
    }],
    foeTeam: [{
      species: 'Snorlax', name: 'Saco de boxeo', level: 50, ability: 'Sturdy', nature: 'Careful',
      moves: ['Splash'],
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      evs: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
    }],
    practice: true,
    names: ['Tú', 'Saco de boxeo'],
  });

  it('ofrece cientos de movimientos con coreografía real y filtra entradas inexistentes', () => {
    expect(SHOWDOWN_ANIMATED_MOVE_IDS.length).toBeGreaterThan(500);
    expect(SHOWDOWN_ANIMATED_MOVE_IDS).toContain('flamethrower');
    expect(SHOWDOWN_ANIMATED_MOVE_IDS).toContain('surf');
    expect(SHOWDOWN_ANIMATED_MOVE_IDS.filter((id) => moveVisual(id).exists).length).toBeGreaterThan(400);
  });

  it('el saco tiene un solo Pokémon con mil millones de PS y no ataca', () => {
    const battle = practiceBattle();
    const initial = battle.state();
    expect(initial.me).toHaveLength(1);
    expect(initial.me[0].species).toBe('Pikachu');
    expect(initial.foe).toHaveLength(1);
    expect(initial.foe[0].max).toBe(1_000_000_000);

    for (let turn = 0; turn < 3; turn++) {
      expect(battle.act('move 1')).toBe(true);
      const events = battle.events().join('\n');
      const rivalMoves = events.split('\n').filter((line) => line.startsWith('|move|p2'));
      expect(rivalMoves.length).toBeGreaterThan(0);
      expect(rivalMoves.every((line) => line.includes('|Splash|'))).toBe(true);
      const foe = battle.state().foe[0];
      expect(foe.hp).toBe(1_000_000_000);
      expect(foe.fainted).toBe(false);
      expect(battle.state().ended).toBe(false);
    }
  });
});
