import { describe, it, expect } from 'vitest';
import { Battle } from '@pkmn/sim';

const blankEVs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const fullIVs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
const mon = (species, ability, moves, extra = {}) => ({
  species, ability, moves, level: 50, evs: { ...blankEVs }, ivs: { ...fullIVs },
  ...extra,
});
function battle(team1, team2) {
  const b = new Battle({ formatid: 'gen9customgame', send: () => {} });
  b.setPlayer('p1', { name: 'Jugador', team: team1 });
  b.setPlayer('p2', { name: 'Rival', team: team2 });
  b.makeChoices('default', 'default');
  return b;
}
const play = (b, p1 = 'move 1', p2 = 'move 1') => {
  b.makeChoices(p1, p2);
  return b.log.join('\n');
};

describe('auditoría dirigida de habilidades y movimientos', () => {
  it('Intimidación reduce el Ataque al entrar', () => {
    const b = battle(
      [mon('Arcanine', 'Intimidate', ['Flamethrower'])],
      [mon('Gyarados', 'Intimidate', ['Waterfall'])],
    );
    const log = b.log.join('\n');
    expect(log).toMatch(/\[from\] ability: Intimidate/);
    expect(log).toMatch(/\|-unboost\|p2a: Gyarados\|atk\|1/);
  });

  it('Sequía activa el sol al entrar', () => {
    const b = battle(
      [mon('Ninetales', 'Drought', ['Flamethrower'])],
      [mon('Pikachu', 'Static', ['Thunderbolt'])],
    );
    expect(b.log.join('\n')).toMatch(/\|-weather\|SunnyDay/);
  });

  it('Absorbe Agua anula un ataque de Agua y activa la habilidad', () => {
    const b = battle(
      [mon('Vaporeon', 'Water Absorb', ['Tackle'])],
      [mon('Jolteon', 'Volt Absorb', ['Surf'])],
    );
    play(b, 'move 1', 'move 1');
    const log = play(b, 'move 1', 'move 1');
    expect(log).toMatch(/\[from\] ability: Water Absorb/);
    expect(log).toMatch(/\|-activate\|p1a: Vaporeon\|ability: Water Absorb/);
  });

  it('Robustez evita el KO desde PS completos', () => {
    const b = battle(
      [mon('Sudowoodo', 'Sturdy', ['Rock Slide'])],
      [mon('Groudon', 'Drought', ['Earthquake'], { level: 100, evs: { ...blankEVs, atk: 252 } })],
    );
    const log = play(b, 'move 1', 'move 1');
    expect(log).toMatch(/\[from\] ability: Sturdy/);
    expect(log).toMatch(/\|-activate\|p1a: Sudowoodo\|ability: Sturdy/);
    expect(b.sides[0].pokemon[0].hp).toBe(1);
  });

  it('Banda Focus deja al Pokémon a 1 PS ante un golpe letal', () => {
    const b = battle(
      [mon('Rattata', 'Run Away', ['Quick Attack'], { item: 'Focus Sash' })],
      [mon('Groudon', 'Drought', ['Earthquake'], { level: 100, evs: { ...blankEVs, atk: 252 } })],
    );
    const log = play(b, 'move 1', 'move 1');
    expect(log).toMatch(/\[from\] item: Focus Sash/);
    expect(b.sides[0].pokemon[0].hp).toBe(1);
  });

  it('Multiescama reduce el daño mientras está a PS completos', () => {
    const b = battle(
      [mon('Dragonite', 'Multiscale', ['Dragon Claw'])],
      [mon('Mamoswine', 'Thick Fat', ['Ice Beam'], { level: 100, evs: { ...blankEVs, spa: 252 } })],
    );
    const log = play(b, 'move 1', 'move 1');
    expect(log).toMatch(/\[from\] ability: Multiscale/);
    expect(b.sides[0].pokemon[0].hp).toBeGreaterThan(0);
  });

  it('Golpe Aéreo de prioridad se ejecuta antes que un ataque normal', () => {
    const b = battle(
      [mon('Rattata', 'Run Away', ['Quick Attack'])],
      [mon('Snorlax', 'Thick Fat', ['Body Slam'])],
    );
    const log = play(b, 'move 1', 'move 1');
    expect(log.indexOf('|move|p1a: Rattata|Quick Attack')).toBeGreaterThanOrEqual(0);
    expect(log.indexOf('|move|p1a: Rattata|Quick Attack')).toBeLessThan(log.indexOf('|move|p2a: Snorlax|Body Slam'));
  });

  it('Doble Filo aplica daño de retroceso al usuario', () => {
    const b = battle(
      [mon('Tauros', 'Intimidate', ['Double-Edge'])],
      [mon('Snorlax', 'Thick Fat', ['Splash'])],
    );
    const log = play(b, 'move 1', 'move 1');
    expect(log).toMatch(/\[from\] Recoil/);
  });

  it('Enlace Férreo hace cinco golpes con Carámbano', () => {
    const b = battle(
      [mon('Cloyster', 'Skill Link', ['Icicle Spear'])],
      [mon('Dragonite', 'Inner Focus', ['Splash'])],
    );
    const log = play(b, 'move 1', 'move 1');
    expect(log).toMatch(/\|-hitcount\|p2a: Dragonite\|5/);
  });
});
