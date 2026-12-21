import cintia from './cintia.json';
// Añadir un entrenador = crear su JSON (canon + gen9 + adaptaciones) y listarlo aquí.
export const TRAINERS = [cintia];
/** Equipo de combate (versión Gen 9). Niveles 1-3: equipo del juego; 4-6: equipo reforzado. El `canon` nunca se toca. */
export const trainerTeam = (t, level) => JSON.parse(JSON.stringify(t.gen9[level <= 3 ? 'normal' : 'tope']));
