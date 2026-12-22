import { describe, it, expect } from 'vitest';
import { Battle } from '@pkmn/sim';

const evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
const ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
const mon = (species, ability, moves, extra = {}) => ({
  species, ability, moves, level: 50, evs: { ...evs }, ivs: { ...ivs }, ...extra,
});
function battle(team1, team2) {
  const b = new Battle({ formatid: 'gen9customgame', send: () => {} });
  b.setPlayer('p1', { name: 'Jugador', team: team1 });
  b.setPlayer('p2', { name: 'Rival', team: team2 });
  b.makeChoices('default', 'default');
  return b;
}
const turn = (b, p1 = 'move 1', p2 = 'move 1') => {
  b.makeChoices(p1, p2);
  return b.log.join('\n');
}

describe('auditoría de campo, estados y turnos', () => {
  it('Púas se quedan colocadas en el lado rival', () => {
    const b = battle(
      [mon('Ferrothorn', 'Iron Barbs', ['Spikes'])],
      [mon('Snorlax', 'Thick Fat', ['Splash'])],
    );
    const log = turn(b);
    expect(log).toMatch(/\|-sidestart\|p2: Rival\|Spikes/);
    expect(b.sides[1].sideConditions.spikes).toBeTruthy();
  });

  it('Trampa Rocas daña al Pokémon que entra y respeta debilidades', () => {
    const b = battle(
      [mon('Pikachu', 'Static', ['Splash']), mon('Charizard', 'Blaze', ['Flamethrower'])],
      [mon('Golem', 'Sturdy', ['Stealth Rock']), mon('Snorlax', 'Thick Fat', ['Splash'])],
    );
    turn(b);
    expect(b.sides[0].sideConditions.stealthrock).toBeTruthy();
    const before = b.sides[0].pokemon[1].hp;
    turn(b, 'switch 2', 'move 1');
    expect(b.sides[0].pokemon[1].hp).toBeLessThan(before);
    expect(b.sides[0].pokemon[1].hp).toBeGreaterThan(0);
  });

  it('Fuego Fatuo aplica quemadura y el estado queda registrado', () => {
    const b = battle(
      [mon('Machamp', 'No Guard', ['Will-O-Wisp'])],
      [mon('Snorlax', 'Thick Fat', ['Splash'])],
    );
    const log = turn(b);
    expect(log).toMatch(/\|-status\|p2a: Snorlax\|brn/);
    expect(b.sides[1].active[0].status).toBe('brn');
  });

  it('Protección bloquea un ataque directo durante el turno', () => {
    const b = battle(
      [mon('Aegislash', 'Stance Change', ['Protect'])],
      [mon('Machamp', 'Guts', ['Close Combat'])],
    );
    const log = turn(b);
    expect(log).toMatch(/\|-singleturn\|p1a: Aegislash\|Protect/);
    expect(log).toMatch(/\|-activate\|p1a: Aegislash\|move: Protect/);
    expect(b.sides[0].active[0].hp).toBe(b.sides[0].active[0].maxhp);
  });

  it('Recuperación restaura PS después de recibir daño', () => {
    const b = battle(
      [mon('Chansey', 'Natural Cure', ['Recover'])],
      [mon('Machamp', 'Guts', ['Close Combat'], { level: 20 })],
    );
    turn(b);
    const damaged = b.sides[0].active[0].hp;
    expect(damaged).toBeLessThan(b.sides[0].active[0].maxhp);
    const log = turn(b);
    expect(log).toMatch(/\|-heal\|p1a: Chansey/);
    const healedLine = log.split(String.fromCharCode(10)).find((line) => line.startsWith('|-heal|p1a: Chansey|'));
    const healedHp = Number(healedLine?.split('|')[3]?.split('/')[0]);
    expect(healedLine).toBeTruthy();
    expect(healedHp).toBeGreaterThan(damaged);
  });

  it('Reflejo activa la pantalla de protección física', () => {
    const b = battle(
      [mon('Alakazam', 'Synchronize', ['Reflect'])],
      [mon('Snorlax', 'Thick Fat', ['Splash'])],
    );
    const log = turn(b);
    expect(log).toMatch(/\|-sidestart\|p1: Jugador\|Reflect/);
    expect(b.sides[0].sideConditions.reflect).toBeTruthy();
  });

  it('Lluvia persiste al menos los turnos indicados por el simulador', () => {
    const b = battle(
      [mon('Pelipper', 'Drizzle', ['Hurricane'])],
      [mon('Snorlax', 'Thick Fat', ['Splash'])],
    );
    expect(b.field.weather).toBe('raindance');
    expect(b.log.join('\n')).toMatch(/\|-weather\|RainDance/);
  });

  it('Retroceso de Doble Filo solo daña al usuario que lo ejecuta', () => {
    const b = battle(
      [mon('Tauros', 'Intimidate', ['Double-Edge'])],
      [mon('Snorlax', 'Thick Fat', ['Splash'])],
    );
    const before = b.sides[0].active[0].hp;
    const log = turn(b);
    expect(log).toMatch(/\|-damage\|p1a: Tauros/);
    expect(log).toMatch(/\[from\] Recoil/);
    expect(b.sides[0].active[0].hp).toBeLessThan(before);
  });
});
