import { rawRandomTeam, describeTeam, prepareTeamStats, allPokemonDex, getPokemonEditorData } from '../engine/index.js';
import { getShopCatalog } from './shop.js';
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

export const REGIONAL_GENERATIONS = Object.freeze({
  kanto: 1, johto: 2, hoenn: 3, sinnoh: 4, teselia: 5,
  kalos: 6, alola: 7, galar: 8, paldea: 9,
});

/** Selecciona seis evoluciones finales de la generación nativa de la región. */
export function generateRegionalGiftTeam(regionId, random = Math.random) {
  const generation = REGIONAL_GENERATIONS[regionId];
  if (!generation) throw new Error('Región no válida para generar el equipo de regalo.');
  const eligible = getShopCatalog().filter((pokemon) =>
    pokemon.regionGeneration === generation && !pokemon.nfe
      && (!pokemon.forme || /^(?:alola|galar|hisui|paldea)(?:-|$)/i.test(pokemon.forme)),
  );
  // No se repiten dos formas de una misma especie base en el equipo de regalo.
  const families = new Map();
  for (const pokemon of eligible) {
    const variants = families.get(pokemon.baseSpecies) || [];
    variants.push(pokemon);
    families.set(pokemon.baseSpecies, variants);
  }
  const pool = [...families.values()];
  if (pool.length < 6) throw new Error('No hay suficientes Pokémon válidos para esta región.');
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 6).map((variants) => variants[Math.floor(random() * variants.length)].name);
}

/** Construye el equipo fijo del torneo; no depende del equipo habitual ni permite mezclar regiones. */
export function buildRegionalGiftTeam(speciesNames, difficulty = 3, regionId = null) {
  if (!Array.isArray(speciesNames) || speciesNames.length !== 6 || new Set(speciesNames).size !== 6) {
    throw new Error('El equipo regional debe contener seis Pokémon distintos.');
  }
  const catalog = new Map(allPokemonDex().map((pokemon) => [pokemon.name, pokemon]));
  const sets = speciesNames.map((name) => {
    const pokemon = catalog.get(name);
    const shopEntry = getShopCatalog().find((entry) => entry.id === name);
    if (!pokemon || !shopEntry || (regionId && shopEntry.regionGeneration !== REGIONAL_GENERATIONS[regionId])) {
      throw new Error('El equipo regional contiene un Pokémon no válido o no evolucionado.');
    }
    return {
      species: pokemon.name, level: 50, nature: 'Serious', item: '',
      moves: getPokemonEditorData(pokemon.name).moves.slice(0, 4).map((move) => move.name),
    };
  });
  return prepareTeamStats(sets, difficulty, true);
}
