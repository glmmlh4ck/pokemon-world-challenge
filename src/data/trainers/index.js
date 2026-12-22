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

import { prepareTeamStats } from '../../engine/index.js';

// Campeones y campeones honoríficos de las nueve regiones.
export const TRAINERS = [
  azul, lance, maximo, wallace, cintia, mirto, iris, dianta, kukui, hau, leon, sagita, pruebaAnimaciones,
];

/** Equipos de seis Pokémon al nivel 50, con IVs/EVs adaptados a la dificultad. */
export const trainerTeam = (t, difficulty = 3) => prepareTeamStats(JSON.parse(JSON.stringify(t.gen9.normal)).map((p) => ({ ...p, level: 50 })), difficulty, false);
