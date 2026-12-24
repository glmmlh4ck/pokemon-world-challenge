import { describe, expect, it } from 'vitest';
import { KANTO_LEAGUE_STAGES } from '../src/game/regional-tournaments.js';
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
