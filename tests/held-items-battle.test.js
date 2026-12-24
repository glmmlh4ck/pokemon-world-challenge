import { describe, it, expect } from 'vitest';
import { createBattle } from '../src/engine/index.js';

const makeBattle = (player, foe = { species: 'Snorlax', level: 50, moves: ['Splash'] }) => createBattle({
  playerTeam: [{ level: 50, ...player }],
  foeTeam: [foe],
  decide: () => 'move 1',
  level: { priv: false },
  names: ['Jugador', 'Rival'],
});

describe('efectos reales de objetos equipados en combate', () => {
  it('Life Orb aumenta el daño y aplica retroceso al usuario tras atacar', () => {
    const battle = makeBattle({
      species: 'Pikachu', item: 'Life Orb',
      ability: 'Static', moves: ['Thunderbolt'],
      nature: 'Timid',
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      evs: { hp: 0, atk: 0, def: 0, spa: 252, spd: 4, spe: 252 },
    });
    const before = battle.state().me[0];
    expect(before.item).toBe('Life Orb');
    expect(battle.act('move 1')).toBe(true);
    const after = battle.state().me[0];
    expect(after.hp).toBeLessThan(before.hp);
    expect(battle.events().some((line) => /item: Life Orb/i.test(line))).toBe(true);
  });

  it('Assault Vest refleja el aumento real de Defensa Especial en las estadísticas mostradas', () => {
    const battle = makeBattle({
      species: 'Pikachu', item: 'Assault Vest',
      ability: 'Static', moves: ['Thunderbolt'],
      nature: 'Calm',
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      evs: { hp: 252, atk: 0, def: 0, spa: 0, spd: 252, spe: 4 },
    });
    const pikachu = battle.state().me[0];
    expect(pikachu.item).toBe('Assault Vest');
    expect(pikachu.itemStats.spd).toBe(Math.floor(pikachu.stats.spd * 1.5));
  });

  it('Leftovers se activa al final del turno después de recibir daño de retroceso', () => {
    const battle = makeBattle({
      species: 'Snorlax', item: 'Leftovers',
      ability: 'Immunity', moves: ['Double-Edge'],
      nature: 'Careful',
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      evs: { hp: 252, atk: 252, def: 0, spa: 0, spd: 4, spe: 0 },
    });
    expect(battle.act('move 1')).toBe(true);
    expect(battle.events().some((line) => /item: Leftovers/i.test(line))).toBe(true);
  });
});
