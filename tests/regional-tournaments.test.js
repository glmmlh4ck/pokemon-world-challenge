import { describe, expect, it } from 'vitest';
import { KANTO_LEAGUE_STAGES, REGIONAL_LEAGUES } from '../src/game/regional-tournaments.js';
import { trainerTeam } from '../src/data/trainers/index.js';
import { newPlayerTeam } from '../src/game/team.js';
import { createBattle } from '../src/engine/index.js';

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
