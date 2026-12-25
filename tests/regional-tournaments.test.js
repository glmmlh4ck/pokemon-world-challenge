import { describe, expect, it } from 'vitest';
import { KANTO_LEAGUE_STAGES, REGIONAL_LEAGUES } from '../src/game/regional-tournaments.js';
import { trainerTeam } from '../src/data/trainers/index.js';
import { newPlayerTeam, generateRegionalGiftTeam, buildRegionalGiftTeam, REGIONAL_GENERATIONS } from '../src/game/team.js';
import { createBattle, allPokemonDex, buildSpeciesMoveset } from '../src/engine/index.js';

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
    for (const [regionId, generation] of Object.entries(REGIONAL_GENERATIONS)) {
      const names = generateRegionalGiftTeam(regionId, () => 0.37);
      expect(names).toHaveLength(6);
      expect(new Set(names).size).toBe(6);
      for (const name of names) {
        expect(dex.get(name)?.gen, regionId + ' · ' + name).toBe(generation);
        expect(dex.get(name)?.nfe, regionId + ' · ' + name).toBe(false);
      }
      const team = buildRegionalGiftTeam(names, 2, regionId);
      expect(team).toHaveLength(6);
      for (const set of team) {
        const legalMoves = new Set(buildSpeciesMoveset(set.species));
        expect(set.moves, regionId + ' · ' + set.species).toHaveLength(4);
        expect(set.moves.every((move) => legalMoves.has(move))).toBe(true);
        expect(set.moves).not.toEqual(['Tackle', 'Protect', 'Rest', 'Facade']);
      }
    }
  });

  it('rechaza equipos incompletos o con Pokémon repetidos', () => {
    expect(() => buildRegionalGiftTeam(['Pikachu'], 2)).toThrow(/seis Pokémon/i);
    expect(() => buildRegionalGiftTeam(['Pikachu','Pikachu','Charizard','Blastoise','Venusaur','Gengar'], 2)).toThrow(/seis Pokémon/i);
    expect(() => buildRegionalGiftTeam(['Bulbasaur','Charizard','Blastoise','Nidoking','Gengar','Dragonite'], 2, 'johto')).toThrow(/no válido/i);
  });
});
