import es from './es.js';
import names from './names.es.json';
const DICT = { es }; let lang = 'es';
export const setLang = (l) => { if (DICT[l]) lang = l; };
export const t = (k) => DICT[lang][k] ?? k;
/** Nombre localizado de especie/movimiento/habilidad; si no hay traducción, el original. */
export const nm = (kind, name) => (name ? names[kind]?.[String(name).toLowerCase().replace(/[^a-z0-9]/g, '')] ?? name : '');
