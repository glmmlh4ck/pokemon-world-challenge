import { describe, it, expect } from 'vitest';
import { prepareTeamStats, createBattle } from '../src/engine/index.js';
import { Battle } from '@pkmn/sim';

const base = (species, extra = {}) => ({ species, ability: 'Run Away', moves: ['Tackle'], level: 50, ...extra });

describe('géneros Pokémon', () => {
  it('respeta especies exclusivamente femeninas, masculinas y sin género', () => {
    const team = prepareTeamStats([
      base('Nidorina'),
      base('Nidoking'),
      base('Magnemite'),
    ], 3, true);
    expect(team.map((p) => p.gender)).toEqual(['F', 'M', 'N']);
  });

  it('asigna un género estable según la proporción de la especie', () => {
    const sets = [base('Pikachu'), base('Combee'), base('Salandit')];
    const first = prepareTeamStats(sets, 3, true).map((p) => p.gender);
    const second = prepareTeamStats(sets, 3, true).map((p) => p.gender);
    expect(first).toEqual(second);
    expect(first.every((g) => ['M', 'F', 'N'].includes(g))).toBe(true);
  });

  it('aplica las formas con estadísticas y diseños específicos por género', () => {
    const female = prepareTeamStats([base('Indeedee', { gender: 'F', ability: 'Psychic Surge' })], 3, true)[0];
    const male = prepareTeamStats([base('Indeedee', { gender: 'M', ability: 'Psychic Surge' })], 3, true)[0];
    expect(female.species).toBe('Indeedee-F');
    expect(male.species).toBe('Indeedee');
  });

  it('adapta habilidades que dependen de la forma por género', () => {
    const femaleMeowstic = prepareTeamStats([base('Meowstic', { gender: 'F', ability: 'Prankster' })], 3, true)[0];
    expect(femaleMeowstic.species).toBe('Meowstic-F');
    expect(['Keen Eye', 'Infiltrator', 'Competitive']).toContain(femaleMeowstic.ability);
  });

  it('Atracción solo funciona entre Pokémon de distinto género', () => {
    const run = (targetGender) => {
      const b = new Battle({ formatid: 'gen9customgame', send: () => {} });
      b.setPlayer('p1', { name: 'Jugador', team: [base('Nidorino', { gender: 'M', ability: 'Poison Point', moves: ['Attract'] })] });
      b.setPlayer('p2', { name: 'Rival', team: [base('Nidorina', { gender: targetGender, ability: 'Poison Point', moves: ['Splash'] })] });
      b.makeChoices('default', 'default');
      b.makeChoices('move 1', 'move 1');
      return b.sides[1].active[0].volatiles.attract;
    };
    expect(run('F')).toBeTruthy();
    expect(run('M')).toBeFalsy();
  });

  it('el estado que recibe la interfaz conserva el género y los datos de movimientos', () => {
    const b = createBattle({
      playerTeam: prepareTeamStats([base('Nidorina', { gender: 'F', ability: 'Poison Point' })], 3, true),
      foeTeam: prepareTeamStats([base('Nidoking', { gender: 'M', ability: 'Poison Point' })], 3, false),
      decide: () => 'move 1',
      level: { priv: false },
    });
    const state = b.state();
    expect(state.me[0].gender).toBe('F');
    expect(state.foe[0].gender).toBe('M');
    expect(state.me[0].moves[0]).toHaveProperty('pp');
    expect(state.me[0].stats).toHaveProperty('atk');
  });
});
