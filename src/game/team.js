import { rawRandomTeam, describeTeam, prepareTeamStats } from '../engine/index.js';
// Evoluciones finales, salvo Pokémon que sacan partido a Mineral Evolutivo (lista ampliable).
export const EVIOLITE_EXCEPTIONS = ['Chansey', 'Dusclops', 'Clefairy', 'Porygon2', 'Rhydon', 'Doublade'];
export const isAllowed = (d) => !d.nfe || EVIOLITE_EXCEPTIONS.includes(d.species);
export function newPlayerTeam(difficulty = 3, seed = null) {
  for (let i = 0; i < 200; i++) {
    const attemptSeed = seed ? seed.map((value, index) => (value + Math.imul(i + 1, 0x9e3779b9 + index * 0x10001)) >>> 0) : null;
    const t = rawRandomTeam(attemptSeed);
    if (describeTeam(t).every(isAllowed)) return prepareTeamStats(t.map((p) => ({ ...p, level: 50 })), difficulty, true);
  }
  throw new Error('No se pudo generar un equipo válido');
}
