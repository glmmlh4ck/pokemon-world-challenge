import { rawRandomTeam, describeTeam, prepareTeamStats } from '../engine/index.js';
// Evoluciones finales, salvo Pokémon que sacan partido a Mineral Evolutivo (lista ampliable).
export const EVIOLITE_EXCEPTIONS = ['Chansey', 'Dusclops', 'Clefairy', 'Porygon2', 'Rhydon', 'Doublade'];
export const isAllowed = (d) => !d.nfe || EVIOLITE_EXCEPTIONS.includes(d.species);
export function newPlayerTeam(difficulty = 3) {
  for (let i = 0; i < 200; i++) {
    const t = rawRandomTeam();
    if (describeTeam(t).every(isAllowed)) return prepareTeamStats(t.map((p) => ({ ...p, level: 50 })), difficulty, true);
  }
  throw new Error('No se pudo generar un equipo válido');
}
