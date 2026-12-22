// Catálogo inicial de temas de combate disponibles en el directorio público de Showdown.
// No se descargan ni se redistribuyen: el navegador los reproduce desde el servidor de Showdown.
// Las pistas son temas genéricos de juego/categoría, no temas individuales de cada campeón.
const SHOWDOWN_AUDIO = 'https://play.pokemonshowdown.com/audio/';
const make = (id, title, game, category = 'Entrenador') => ({
  id, title, game, category, url: `${SHOWDOWN_AUDIO}${id}.ogg`,
});

export const BATTLE_MUSIC = [
  { id: 'local-default', title: 'Tema de combate', game: 'Local', category: 'General', url: null },
  make('bw-rival', 'Rival', 'Negro y Blanco', 'Rival'),
  make('bw-subway-trainer', 'Metro Batalla', 'Negro y Blanco', 'Entrenador especial'),
  make('bw-trainer', 'Entrenador', 'Negro y Blanco'),
  make('bw2-homika-dogars', 'Homika / Roxie', 'Negro 2 y Blanco 2', 'Personaje'),
  make('bw2-kanto-gym-leader', 'Líderes de gimnasio de Kanto', 'Negro 2 y Blanco 2', 'Gimnasio'),
  make('bw2-rival', 'Rival', 'Negro 2 y Blanco 2', 'Rival'),
  make('colosseum-miror-b', 'Miror B.', 'Pokémon Colosseum', 'Personaje'),
  make('dpp-rival', 'Rival', 'Diamante, Perla y Platino', 'Rival'),
  make('dpp-trainer', 'Entrenador', 'Diamante, Perla y Platino'),
  make('hgss-johto-trainer', 'Entrenador de Johto', 'HeartGold y SoulSilver'),
  make('hgss-kanto-trainer', 'Entrenador de Kanto', 'HeartGold y SoulSilver'),
  make('oras-rival', 'Rival', 'Rubí Omega y Zafiro Alfa', 'Rival'),
  make('oras-trainer', 'Entrenador', 'Rubí Omega y Zafiro Alfa'),
  make('sm-rival', 'Rival', 'Sol y Luna', 'Rival'),
  make('sm-trainer', 'Entrenador', 'Sol y Luna'),
  make('spl-elite4', 'Alto Mando', 'Pokémon Stadium / Showdown', 'Alto Mando'),
  make('xd-miror-b', 'Miror B.', 'Pokémon XD', 'Personaje'),
  make('xy-rival', 'Rival', 'X e Y', 'Rival'),
  make('xy-trainer', 'Entrenador', 'X e Y'),
];

// Se elige una pista distinta a la del combate anterior para que la música
// vaya variando incluso cuando se desafía varias veces al mismo entrenador.
const RANDOM_TRACKS = BATTLE_MUSIC.filter((track) => track.url);
let previousRandomTrackId = null;

// El argumento random permite probar la selección de forma determinista.
export const getRandomBattleMusic = (random = Math.random) => {
  const options = RANDOM_TRACKS.filter((track) => track.id !== previousRandomTrackId);
  const pool = options.length ? options : RANDOM_TRACKS;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  const track = pool[index];
  previousRandomTrackId = track.id;
  return track;
};

// Compatibilidad con la llamada existente desde la vista de combate.
export const getTrainerMusic = () => getRandomBattleMusic();
