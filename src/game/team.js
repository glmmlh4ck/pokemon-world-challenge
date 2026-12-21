import { rawRandomTeam, describeTeam } from '../engine/index.js';
// Evoluciones finales, salvo Pokémon que sacan partido a Mineral Evolutivo (lista ampliable).
export const EVIOLITE_EXCEPTIONS = ['Chansey', 'Dusclops', 'Clefairy', 'Porygon2', 'Rhydon', 'Doublade'];
export const isAllowed = (d) => !d.nfe || EVIOLITE_EXCEPTIONS.includes(d.species);
export function newPlayerTeam() {
  for (let i = 0; i < 200; i++) { const t = rawRandomTeam(); if (describeTeam(t).every(isAllowed)) return t; }
  throw new Error('No se pudo generar un equipo válido');
}
