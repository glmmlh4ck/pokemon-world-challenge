import cintia from './cintia.json';
import azul from './azul.json';
import lance from './lance.json';
import maximo from './maximo.json';
import wallace from './wallace.json';
import mirto from './mirto.json';
import iris from './iris.json';
import dianta from './dianta.json';
import kukui from './kukui.json';
import hau from './hau.json';
import leon from './leon.json';
import sagita from './sagita.json';
import pruebaAnimaciones from './prueba-animaciones.json';

import { prepareTeamStats, rawRandomTeam } from '../../engine/index.js';

// Campeones y campeones honoríficos de las nueve regiones.
export const TRAINERS = [
  azul, lance, maximo, wallace, cintia, mirto, iris, dianta, kukui, hau, leon, sagita, pruebaAnimaciones,
];

/** Equipos de seis Pokémon al nivel 50, con IVs/EVs adaptados a la dificultad. */
const REGIONAL_TRAINER_ID = /-(?:kanto|johto|hoenn|sinnoh|teselia|kalos|alola|galar|paldea)$/i;

/** Los rivales regionales pueden abrir con cualquiera de sus seis Pokémon.
 * Solo se cambia la posición inicial; el equipo y los sets canónicos permanecen intactos.
 */
export const trainerTeam = (t, difficulty = 3, previousTeam = null, random = Math.random) => {
  const source = previousTeam || (t.id === 'prueba-animaciones' ? rawRandomTeam() : t.gen9.normal);
  const team = JSON.parse(JSON.stringify(source)).map((p) => ({ ...p, level: 50 }));
  if (!previousTeam && REGIONAL_TRAINER_ID.test(t.id || '') && team.length > 1) {
    const leadIndex = Math.min(team.length - 1, Math.floor(random() * team.length));
    [team[0], team[leadIndex]] = [team[leadIndex], team[0]];
  }
  return prepareTeamStats(team, difficulty, false);
};
