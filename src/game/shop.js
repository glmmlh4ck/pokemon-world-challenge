import { allPokemonDex } from '../engine/index.js';

export const REGION_BY_GENERATION = {
  1: { id: 'kanto', name: 'Kanto' },
  2: { id: 'johto', name: 'Johto' },
  3: { id: 'hoenn', name: 'Hoenn' },
  4: { id: 'sinnoh', name: 'Sinnoh' },
  5: { id: 'unova', name: 'Teselia' },
  6: { id: 'kalos', name: 'Kalos' },
  7: { id: 'alola', name: 'Alola' },
  8: { id: 'galar', name: 'Galar' },
  9: { id: 'paldea', name: 'Paldea' },
};

// Familias legendarias y singulares: se compara por especie base para cubrir todas sus formas.
const normalizeSpecies = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const LEGENDARY_FAMILIES = new Set(`
Articuno Zapdos Moltres Mewtwo Mew Raikou Entei Suicune Lugia Ho-Oh Celebi
Regirock Regice Registeel Latias Latios Kyogre Groudon Rayquaza Jirachi Deoxys
Uxie Mesprit Azelf Dialga Palkia Heatran Regigigas Giratina Cresselia Phione Manaphy Darkrai Shaymin Arceus
Victini Cobalion Terrakion Virizion Tornadus Thundurus Reshiram Zekrom Landorus Kyurem Keldeo Meloetta Genesect
Xerneas Yveltal Zygarde Diancie Hoopa Volcanion
Type-Null Silvally Tapu-Koko Tapu-Lele Tapu-Bulu Tapu-Fini Cosmog Cosmoem Solgaleo Lunala Necrozma Magearna Marshadow Zeraora Meltan Melmetal
Zacian Zamazenta Eternatus Kubfu Urshifu Zarude Regieleki Regidrago Glastrier Spectrier Calyrex
Enamorus Wo-Chien Chien-Pao Ting-Lu Chi-Yu Koraidon Miraidon Ogerpon Terapagos Okidogi Munkidori Fezandipiti Pecharunt
`.trim().split(/\s+/).map(normalizeSpecies));

export const isLegendaryFamily = (pokemon) => LEGENDARY_FAMILIES.has(normalizeSpecies(pokemon.baseSpecies || pokemon.name));

/** La tienda solo vende formas base: nada de Mega, Gigamax ni disfraces/formas alternativas de Pikachu. */
export function isShopEligiblePokemon(pokemon) {
  const name = String(pokemon?.name || '');
  const forme = String(pokemon?.forme || '');
  if (/(?:^|[- ])Mega(?:[- ]|$)/i.test(name) || /mega|gmax|gigantamax/i.test(forme)) return false;
  const base = normalizeSpecies(pokemon?.baseSpecies || name);
  if (base === 'pikachu' && normalizeSpecies(name) !== 'pikachu') return false;
  return true;
}

export function priceForPokemon(pokemon) {
  const stats = pokemon.baseStats || {};
  const bst = Object.values(stats).reduce((sum, value) => sum + Number(value || 0), 0);
  const legendary = isLegendaryFamily(pokemon);
  // Tabla inicial provisional y editable: el precio depende del potencial base y de la rareza.
  const raw = legendary
    ? 1000 + Math.max(0, bst - 600) * 2.5
    : 100 + Math.max(0, bst - 250) * 0.7 + (pokemon.forme ? 20 : 0);
  return Math.max(100, Math.round(raw / 10) * 10);
}

export function getShopCatalog() {
  const dex = allPokemonDex();
  const speciesByName = new Map(dex.map((pokemon) => [pokemon.name, pokemon]));
  const originalGeneration = (pokemon) => {
    // Recorre la cadena de preevoluciones. La generación válida es la más antigua
    // de la cadena: así una evolución añadida después hereda la región de su línea,
    // pero una preevolución añadida más tarde no cambia la generación de la especie.
    let current = speciesByName.get(pokemon.baseSpecies) || pokemon;
    let generation = Number(pokemon.gen) || 9;
    const visited = new Set();
    while (current) {
      generation = Math.min(generation, Number(current.gen) || generation);
      if (!current.prevo || visited.has(current.name)) break;
      visited.add(current.name);
      const previous = speciesByName.get(current.prevo);
      if (!previous) break;
      current = speciesByName.get(previous.baseSpecies) || previous;
    }
    return generation;
  };
  return dex.filter(isShopEligiblePokemon).map((pokemon) => {
    const generation = Number(pokemon.gen) || 9;
    const regionGeneration = originalGeneration(pokemon);
    const region = REGION_BY_GENERATION[regionGeneration] || REGION_BY_GENERATION[9];
    const legendary = isLegendaryFamily(pokemon);
    return {
      id: pokemon.name,
      name: pokemon.name,
      forme: pokemon.forme || '',
      baseSpecies: pokemon.baseSpecies,
      sprite: pokemon.sprite,
      types: pokemon.types,
      generation,
      regionGeneration,
      regionId: region.id,
      regionName: region.name,
      baseStats: pokemon.baseStats || {},
      nfe: Boolean(pokemon.nfe),
      legendary,
      price: priceForPokemon(pokemon),
    };
  });
}

export function getLegendaryWins(save, regionId) {
  const progress = save?.progression?.regions?.[regionId];
  const value = Number(progress?.fullTournamentWins ?? progress?.tournamentWins ?? 0);
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

export function getShopItemState(item, save) {
  const owned = save.collection.pokemon.some((entry) => normalizeSpecies(entry.id) === normalizeSpecies(item.id));
  const wins = item.legendary ? getLegendaryWins(save, item.regionId) : 0;
  const locked = item.legendary && wins < 5;
  const affordable = save.wallet.balance >= item.price;
  return {
    owned,
    locked,
    wins,
    affordable,
    canPurchase: !owned && !locked && affordable,
    missingPB: Math.max(0, item.price - save.wallet.balance),
  };
}
