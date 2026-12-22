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

const TRAINER_TRACKS = {
  azul: 'hgss-kanto-trainer',
  lance: 'hgss-johto-trainer',
  maximo: 'oras-trainer',
  wallace: 'oras-trainer',
  cintia: 'dpp-trainer',
  mirto: 'bw-trainer',
  iris: 'bw-trainer',
  dianta: 'xy-trainer',
  kukui: 'sm-trainer',
  hau: 'sm-rival',
};

const BY_ID = new Map(BATTLE_MUSIC.map((track) => [track.id, track]));
export const getTrainerMusic = (trainer) => {
  const id = TRAINER_TRACKS[trainer?.id] || 'local-default';
  return BY_ID.get(id) || BY_ID.get('local-default');
};
