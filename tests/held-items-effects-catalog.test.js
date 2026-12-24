import { describe, it, expect } from 'vitest';
import { createBattle } from '../src/engine/index.js';

const makeBattle = ({ player, foe, playerTeam, decide = () => 'move 1' }) => createBattle({
  playerTeam: playerTeam || [{ level: 50, ...player }],
  foeTeam: [{ level: 50, ...foe }],
  decide,
  level: { priv: false },
  names: ['Jugador', 'Rival'],
});

describe('activación real de familias de objetos equipables', () => {
  it('Sitrus Berry se consume al bajar al 25% de PS y recupera salud', () => {
    const battle = makeBattle({
      player: { species: 'Snorlax', item: 'Sitrus Berry', ability: 'Immunity', moves: ['Splash'] },
      foe: { species: 'Raticate', ability: 'Guts', moves: ['Super Fang'] },
    });
    const before = battle.state().me[0];
    expect(before.item).toBe('Sitrus Berry');
    expect(battle.act('move 1')).toBe(true);
    expect(battle.act('move 1')).toBe(true);
    expect(battle.act('move 1')).toBe(true);
    const after = battle.state().me[0];
    expect(after.item).toBe('');
    expect(after.hp).toBeGreaterThan(0);
    expect(battle.events().some((line) => /Sitrus Berry/i.test(line))).toBe(true);
  });

  it('Choice Scarf bloquea los demás movimientos tras elegir uno', () => {
    const battle = makeBattle({
      player: { species: 'Pikachu', item: 'Choice Scarf', moves: ['Thunderbolt', 'Quick Attack'] },
      foe: { species: 'Snorlax', moves: ['Splash'] },
    });
    expect(battle.act('move 1')).toBe(true);
    const moves = battle.state().moves;
    expect(moves[0].disabled).toBe(false);
    expect(moves[1].disabled).toBe(true);
  });

  it('Rocky Helmet daña al atacante cuando usa un movimiento de contacto', () => {
    const battle = makeBattle({
      player: { species: 'Snorlax', item: 'Rocky Helmet', ability: 'Immunity', moves: ['Splash'] },
      foe: { species: 'Tauros', ability: 'Intimidate', moves: ['Tackle'] },
    });
    const rivalBefore = battle.state().foe[0].hp;
    expect(battle.act('move 1')).toBe(true);
    const rivalAfter = battle.state().foe[0].hp;
    expect(rivalAfter).toBeLessThan(rivalBefore);
    expect(battle.events().some((line) => /Rocky Helmet/i.test(line))).toBe(true);
  });

  it('Flame Orb quema a su portador al final del turno', () => {
    const battle = makeBattle({
      player: { species: 'Snorlax', item: 'Flame Orb', ability: 'Immunity', moves: ['Splash'] },
      foe: { species: 'Snorlax', moves: ['Splash'] },
    });
    expect(battle.act('move 1')).toBe(true);
    expect(battle.state().me[0].status).toBe('brn');
    expect(battle.events().some((line) => /Flame Orb/i.test(line))).toBe(true);
  });

  it('Air Balloon evita Tierra y se rompe al recibir un ataque dañino', () => {
    let rivalTurn = 0;
    const battle = makeBattle({
      player: { species: 'Pikachu', item: 'Air Balloon', moves: ['Splash'] },
      foe: { species: 'Garchomp', moves: ['Earthquake', 'Tackle'] },
      decide: () => (++rivalTurn === 1 ? 'move 1' : 'move 2'),
    });
    const hpBefore = battle.state().me[0].hp;
    expect(battle.act('move 1')).toBe(true);
    expect(battle.state().me[0].hp).toBe(hpBefore);
    expect(battle.state().me[0].item).toBe('Air Balloon');
    expect(battle.act('move 1')).toBe(true);
    const after = battle.state().me[0];
    expect(after.hp).toBeLessThan(hpBefore);
    expect(after.item).toBe('');
    expect(battle.events().some((line) => /Air Balloon/i.test(line))).toBe(true);
  });

  it('Weakness Policy aumenta Ataque y Ataque Especial tras un golpe supereficaz', () => {
    const battle = makeBattle({
      player: { species: 'Magnezone', item: 'Weakness Policy', ability: 'Sturdy', moves: ['Splash'] },
      foe: { species: 'Garchomp', moves: ['Earthquake'] },
    });
    expect(battle.act('move 1')).toBe(true);
    expect(battle.state().me[0].boosts.atk).toBe(2);
    expect(battle.state().me[0].boosts.spa).toBe(2);
    expect(battle.events().some((line) => /Weakness Policy/i.test(line))).toBe(true);
  });

  it('White Herb restaura las bajadas de estadísticas provocadas por Superpower', () => {
    const battle = makeBattle({
      player: { species: 'Snorlax', item: 'White Herb', ability: 'Immunity', moves: ['Superpower'] },
      foe: { species: 'Snorlax', ability: 'Immunity', moves: ['Splash'] },
    });
    expect(battle.act('move 1')).toBe(true);
    expect(battle.state().me[0].boosts.atk).toBe(0);
    expect(battle.state().me[0].boosts.def).toBe(0);
    expect(battle.events().some((line) => /White Herb/i.test(line))).toBe(true);
  });
});
