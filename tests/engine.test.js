import { describe, it, expect } from 'vitest';
import { Dex } from '@pkmn/sim';
import { effectText } from '../src/engine/effects.js';
import { createBattle, checkSets, describeTeam, spriteKey, allSpriteKeys } from '../src/engine/index.js';
import { decide, LEVELS } from '../src/ai/index.js';
import { newPlayerTeam, isAllowed } from '../src/game/team.js';
import { TRAINERS, trainerTeam } from '../src/data/trainers/index.js';

describe('equipo del jugador', () => {
  it('50 equipos: 6 Pokémon, solo evoluciones finales o excepciones', () => {
    for (let i = 0; i < 50; i++) { const t = newPlayerTeam(); expect(t).toHaveLength(6); expect(describeTeam(t).every(isAllowed)).toBe(true); }
  });
});
describe('entrenadores', () => {
  for (const tr of TRAINERS) for (const v of ['normal', 'tope']) {
    it(`${tr.nombre} ${v}: 6 Pokémon y todo existe en Gen 9`, () => { expect(tr.gen9[v]).toHaveLength(6); expect(checkSets(tr.gen9[v])).toEqual([]); });
  }
  it('el canon no se modifica al crear el equipo de combate', () => {
    const t = TRAINERS[0], antes = JSON.stringify(t.canon); trainerTeam(t, 6)[0].level = 1; expect(JSON.stringify(t.canon)).toBe(antes);
  });
});
describe('combate real 6v6 Gen 9 (@pkmn/sim)', () => {
  for (const level of LEVELS) it(`nivel ${level.id}: termina sin elecciones rechazadas`, () => {
    const b = createBattle({ playerTeam: newPlayerTeam(), foeTeam: trainerTeam(TRAINERS[0], level.id), decide, level });
    let g = 0;
    while (!b.state().ended && g++ < 500) {
      const s = b.state();
      const c = s.forced ? `switch ${s.switches[0]}` : `move ${Math.max(1, s.moves.findIndex((m) => !m.disabled) + 1)}`;
      expect(b.act(c), `elección ${c} turno ${s.turn}`).toBe(true);
    }
    expect(b.state().ended).toBe(true);
    expect(b.events().length).toBeGreaterThan(10);
  });
});
describe('claves de sprite (convención de Showdown)', () => {
  it('formas y nombres con símbolos', () => {
    expect(spriteKey('Ho-Oh')).toBe('hooh'); expect(spriteKey('Mr. Mime')).toBe('mrmime'); expect(spriteKey('Aegislash-Blade')).toBe('AEGISLASH_SWORD');
    expect(spriteKey('Charizard-Mega-X')).toBe('charizard-megax'); expect(spriteKey('Garchomp')).toBe('garchomp');
  });
  it('lista completa sin duplicados', () => { const k = allSpriteKeys(); expect(k.length).toBeGreaterThan(1000); expect(new Set(k).size).toBe(k.length); });
});
describe('texto de efectos en español', () => {
  const fx = (id) => effectText(Dex.forGen(9).moves.get(id));
  it('ejemplos', () => {
    expect(fx('earthquake')).toBe('Solo hace daño.'); expect(fx('sludgebomb')).toContain('30 % de envenenar'); expect(fx('crunch')).toContain('20 % de bajar la Defensa del rival');
    expect(fx('swordsdance')).toContain('Subir el Ataque del usuario'); expect(fx('gigadrain')).toContain('Recupera 50 % del daño');
  });
});
