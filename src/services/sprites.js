// Sprites locales: carpeta public/sprites/<tipo>/<id>.png (el usuario los aporta; si falta uno, la UI muestra un emblema).
// En la versión de un solo archivo (jugar.html, en la raíz del proyecto) la ruta es ./public/sprites/.
export const BASE = import.meta.env.MODE === 'single' ? './public/sprites/' : './sprites/';
// Los archivos de Pokémon/objetos están en mayúsculas; los retratos de entrenadores conservan minúsculas.
export const idOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
