import { describe, expect, it } from 'vitest';
import { KANTO_LEAGUE_STAGES, REGIONAL_LEAGUES } from '../src/game/regional-tournaments.js';
import { trainerTeam } from '../src/data/trainers/index.js';
import { newPlayerTeam, generateRegionalGiftTeam, buildRegionalGiftTeam, REGIONAL_GENERATIONS } from '../src/game/team.js';
import { createBattle, allPokemonDex, moveVisual } from '../src/engine/index.js';
import { getShopCatalog } from '../src/game/shop.js';

describe('Desafío regional de Kanto', () => {
  it('incluye los ocho líderes, los cuatro miembros del Alto Mando y al campeón en el orden correcto', () => {
    expect(KANTO_LEAGUE_STAGES.map((stage) => stage.title)).toEqual([
      'Brock', 'Misty', 'Lt. Surge', 'Erika', 'Koga', 'Sabrina', 'Blaine', 'Giovanni',
      'Lorelei', 'Bruno', 'Agatha', 'Lance', 'Azul',
    ]);
    expect(KANTO_LEAGUE_STAGES.map((stage) => stage.id)).toEqual([
      'brock', 'misty', 'surge', 'erika', 'koga', 'sabrina', 'blaine', 'giovanni',
      'lorelei', 'bruno', 'agatha', 'lance', 'azul',
    ]);
    expect(KANTO_LEAGUE_STAGES.every((stage) => stage.trainer.sprite)).toBe(true);
    expect(KANTO_LEAGUE_STAGES.slice(0, 8).every((stage) => stage.label.startsWith('Gimnasio'))).toBe(true);
  });

  it('prepara equipos de seis Pokémon que el simulador puede cargar para cada rival', () => {
    for (const stage of KANTO_LEAGUE_STAGES) {
      const team = trainerTeam(stage.trainer, 3);
      expect(team).toHaveLength(6);
      const battle = createBattle({ playerTeam: newPlayerTeam(3), foeTeam: team, names: ['Tú', stage.trainer.nombre] });
      expect(battle.state().foe).toHaveLength(6);
      expect(battle.state().foe.every((pokemon) => pokemon.species)).toBe(true);
    }
  });
});

describe('Campaña de las nueve regiones', () => {
  it('incluye Johto, Hoenn, Sinnoh, Teselia, Kalos, Alola, Galar y Paldea con trece desafíos', () => {
    expect(Object.keys(REGIONAL_LEAGUES)).toEqual(['johto', 'hoenn', 'sinnoh', 'teselia', 'kalos', 'alola', 'galar', 'paldea']);
    for (const [regionId, stages] of Object.entries(REGIONAL_LEAGUES)) {
      expect(stages, regionId).toHaveLength(13);
      expect(stages.slice(0, 8).every((stage) => stage.label.startsWith('Gimnasio') || stage.label.startsWith('Gran Prueba') || stage.label.startsWith('Estadio'))).toBe(true);
      expect(stages.slice(8, 12).every((stage) => stage.label.startsWith('Alto Mando') || stage.label.includes('Copa') || stage.label.includes('Desafío'))).toBe(true);
      expect(stages[12].kind).toBe('champion');
      expect(stages.every((stage) => stage.trainer.sprite && stage.trainer.gen9.normal.length === 6)).toBe(true);
    }
  });

  it('carga en el simulador los equipos completos de todos los entrenadores regionales', () => {
    for (const [regionId, stages] of Object.entries(REGIONAL_LEAGUES)) {
      for (const stage of stages) {
        const team = trainerTeam(stage.trainer, 3);
        expect(team, regionId + ' · ' + stage.title).toHaveLength(6);
        const battle = createBattle({ playerTeam: newPlayerTeam(3), foeTeam: team, names: ['Tú', stage.trainer.nombre] });
        expect(battle.state().foe, regionId + ' · ' + stage.title).toHaveLength(6);
        expect(battle.state().foe.every((pokemon) => pokemon.species)).toBe(true);
      }
    }
  });
});

describe('Equipos de regalo regionales', () => {
  it('genera seis Pokémon distintos, de la generación correcta y en fase evolutiva final', () => {
    const dex = new Map(allPokemonDex().map((pokemon) => [pokemon.name, pokemon]));
    const catalog = new Map(getShopCatalog().map((pokemon) => [pokemon.name, pokemon]));
    for (const [regionId, generation] of Object.entries(REGIONAL_GENERATIONS)) {
      const names = generateRegionalGiftTeam(regionId, () => 0.37);
      expect(names).toHaveLength(6);
      expect(new Set(names).size).toBe(6);
      expect(new Set(names.map((name) => catalog.get(name)?.baseSpecies)).size).toBe(6);
      for (const name of names) {
        expect(catalog.get(name)?.regionGeneration, regionId + ' · ' + name).toBe(generation);
        expect(dex.get(name)?.nfe, regionId + ' · ' + name).toBe(false);
      }
      expect(buildRegionalGiftTeam(names, 2, regionId)).toHaveLength(6);
      const giftSets = buildRegionalGiftTeam(names, 2, regionId);
      expect(giftSets.every((pokemon) => pokemon.moves.length === 4)).toBe(true);
      expect(giftSets.every((pokemon) => pokemon.moves.every((move) => moveVisual(move).exists))).toBe(true);
      expect(giftSets.every((pokemon) => !['Tackle|Protect|Rest|Facade','Tackle|Facade|Protect|Rest'].includes(pokemon.moves.join('|')))).toBe(true);
    }
  });

  it('rechaza equipos incompletos o con Pokémon repetidos', () => {
    expect(() => buildRegionalGiftTeam(['Pikachu'], 2)).toThrow(/seis Pokémon/i);
    expect(() => buildRegionalGiftTeam(['Pikachu','Pikachu','Charizard','Blastoise','Venusaur','Gengar'], 2)).toThrow(/seis Pokémon/i);
    expect(() => buildRegionalGiftTeam(['Bulbasaur','Charizard','Blastoise','Nidoking','Gengar','Dragonite'], 2, 'johto')).toThrow(/no válido/i);
  });
});


describe('Orden inicial de los rivales regionales', () => {
  it('permite que un líder regional abra con cualquiera de sus seis Pokémon sin alterar el equipo', () => {
    const stage = KANTO_LEAGUE_STAGES[0];
    const original = stage.trainer.gen9.normal.map((pokemon) => pokemon.species);
    const regionalTrainer = { ...stage.trainer, id: stage.trainer.id + '-kanto' };
    const first = trainerTeam(regionalTrainer, 3, null, () => 0);
    const last = trainerTeam(regionalTrainer, 3, null, () => 0.999999);
    expect(first.map((pokemon) => pokemon.species)).toHaveLength(6);
    expect(first[0].species).toBe(original[0]);
    expect(last[0].species).toBe(original[5]);
    expect(new Set(first.map((pokemon) => pokemon.species))).toEqual(new Set(original));
    expect(new Set(last.map((pokemon) => pokemon.species))).toEqual(new Set(original));
  });


  it('randomizes the opening Pokémon for all thirteen trainers in every regional league', () => {
    const allLeagues = { kanto: KANTO_LEAGUE_STAGES, ...REGIONAL_LEAGUES };
    for (const [regionId, stages] of Object.entries(allLeagues)) {
      for (const stage of stages) {
        const original = stage.trainer.gen9.normal.map((pokemon) => pokemon.species);
        const randomized = trainerTeam({ ...stage.trainer, id: stage.trainer.id + '-' + regionId }, 3, null, () => 0.999999);
        expect(randomized[0].species, regionId + ' · ' + stage.title).toBe(original[5]);
        expect(new Set(randomized.map((pokemon) => pokemon.species))).toEqual(new Set(original));
      }
    }
  });

  it('mantiene el orden de los equipos de entrenadores que no pertenecen a una campaña regional', () => {
    const trainer = { id: 'azul', gen9: { normal: KANTO_LEAGUE_STAGES[0].trainer.gen9.normal } };
    const team = trainerTeam(trainer, 3, null, () => 0.999999);
    expect(team[0].species).toBe(trainer.gen9.normal[0].species);
  });
});
