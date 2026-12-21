import { nm } from '../i18n/index.js';
const ST = { brn: 'quemado', par: 'paralizado', slp: 'dormido', frz: 'congelado', psn: 'envenenado', tox: 'gravemente envenenado' };
const STAT = { atk: 'Ataque', def: 'Defensa', spa: 'At. Esp.', spd: 'Def. Esp.', spe: 'Velocidad', accuracy: 'Precisión', evasion: 'Evasión' };
/** Traduce líneas del protocolo de Showdown a mensajes en español. `foe` = nombre del rival. */
export function translate(lines, foe) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
    if (l.startsWith('|split|')) { l = l.slice(7) === 'p1' ? lines[i + 1] : lines[i + 2]; i += 2; } // p1: versión con PS exactos
    const [, k, ...a] = l.split('|');
    const who = (s = '') => (s.startsWith('p1') ? 'Tu ' : `${foe}: `) + s.replace(/^p\d[a-z]?: /, '');
    const mon = (s = '') => nm('species', s.replace(/^p\d[a-z]?: /, ''));
    const fx = [k, ...a], push = (txt, cls = '') => out.push({ txt, cls, fx });
    if (k === 'switch' || k === 'drag') push(`${a[0].startsWith('p1') ? 'Tú sacas' : `${foe} saca`} a ${nm('species', a[1].split(',')[0])}.`, 'sw');
    else if (k === 'move') push(`${who(a[0])} usó ${nm('moves', a[1])}.`);
    else if (k === '-supereffective') push('¡Es muy eficaz!', 'good');
    else if (k === '-resisted') push('No es muy eficaz…');
    else if (k === '-immune') push(`No afecta a ${mon(a[0])}…`);
    else if (k === '-crit') push('¡Golpe crítico!', 'good');
    else if (k === '-miss') push(`${who(a[0])} falló.`);
    else if (k === '-status') push(`${who(a[0])} está ${ST[a[1]] || a[1]}.`);
    else if (k === '-heal') push(`${who(a[0])} recuperó PS.`);
    else if (k === '-boost' || k === '-unboost') push(`${STAT[a[1]] || a[1]} de ${mon(a[0])} ${k === '-boost' ? 'sube' : 'baja'}.`);
    else if (k === 'cant') push(`${who(a[0])} no puede moverse.`);
    else if (k === 'faint') push(`${who(a[0])} se debilitó.`, 'bad');
    else if (k === 'turn') push(`— Turno ${a[0]} —`, 'turn');
    else if (['-damage', '-curestatus', '-sethp', 'detailschange', '-formechange'].includes(k)) push('');
    else if (k === 'win') push(`${a[0] === foe ? foe : 'Tú'} ganas el combate.`, 'turn');
  }
  return out;
}
