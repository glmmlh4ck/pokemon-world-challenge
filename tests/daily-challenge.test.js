import { describe, expect, it } from 'vitest';
import { getDailyChallenge, madridDateKey, millisecondsUntilMadridReset } from '../src/game/daily.js';
import { newPlayerTeam } from '../src/game/team.js';
import { describeTeam } from '../src/engine/index.js';

describe('desafío diario global', () => {
  it('usa la fecha de Madrid aunque el navegador tenga otra zona horaria', () => {
    expect(madridDateKey(new Date('2026-12-23T22:59:59.000Z'))).toBe('2026-12-23');
    expect(madridDateKey(new Date('2026-12-23T23:00:00.000Z'))).toBe('2026-12-24');
  });
  it('elige al mismo entrenador y la misma semilla para una fecha compartida', () => {
    const first = getDailyChallenge(new Date('2026-12-23T12:00:00.000Z'));
    const second = getDailyChallenge(new Date('2026-12-23T21:59:00.000Z'));
    expect(first.dateKey).toBe(second.dateKey);
    expect(first.trainer.id).toBe(second.trainer.id);
    expect(first.teamSeed).toEqual(second.teamSeed);
    expect(first.difficulty).toBe(3);
    expect(first.reward).toBe(35);
    expect(first.trainer.id).not.toBe('prueba-animaciones');
  });
  it('genera el mismo equipo temporal de seis Pokémon para todos los jugadores del día', () => {
    const challenge = getDailyChallenge(new Date('2026-12-23T12:00:00.000Z'));
    const one = newPlayerTeam(3, challenge.teamSeed);
    const two = newPlayerTeam(3, challenge.teamSeed);
    expect(one).toHaveLength(6);
    expect(describeTeam(one).map((p) => p.species)).toEqual(describeTeam(two).map((p) => p.species));
    expect(JSON.stringify(one)).toBe(JSON.stringify(two));
  });
  it('calcula un tiempo positivo hasta el cambio diario', () => {
    expect(millisecondsUntilMadridReset(new Date('2026-12-23T12:00:00.000Z'))).toBeGreaterThan(0);
    expect(millisecondsUntilMadridReset(new Date('2026-12-23T12:00:00.000Z'))).toBeLessThan(24 * 60 * 60 * 1000);
  });
});
