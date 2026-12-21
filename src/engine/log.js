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
    else if (k === 'move') push(`${who(a[0])} usó ${nm('moves', a[1])}.`, a[0].startsWith('p1') ? 'player-action' : 'rival-action');
    else if (k === '-supereffective') push('¡Es muy eficaz!', 'good');
    else if (k === '-resisted') push('No es muy eficaz…');
    else if (k === '-immune') push(`No afecta a ${mon(a[0])}…`);
    else if (k === '-crit') push('¡Golpe crítico!', 'critical');
    else if (k === '-miss') push(`${who(a[0])} falló.`);
    else if (k === '-status') push(`${who(a[0])} está ${ST[a[1]] || a[1]}.`);
    else if (k === '-start') {
      const v = String(a[1] || '').replace(/^move: /, ''), p = /^perish([0-3])$/i.exec(v);
      const labels = { Substitute: 'creó un Sustituto.', Encore: 'ha quedado bajo el efecto de Otra Vez (3 turnos).', Taunt: 'ha quedado afectado por Mofa.', Confusion: 'está confundido.', LeechSeed: 'ha sido alcanzado por Drenadoras.', Yawn: 'se está quedando dormido.', Disable: 'tiene un movimiento anulado.', Torment: 'está bajo Tormento.', Nightmare: 'está sufriendo Pesadilla.', Attract: 'está enamorado.' };
      push(p ? `${who(a[0])} tiene ${p[1]} turnos de Canto Mortal.` : `${who(a[0])} ${labels[v.replace(/\s/g, '')] || `está bajo el efecto de ${v}.`}`, 'sw');
    } else if (k === '-end') {
      const v = String(a[1] || '').replace(/^move: /, ''), p = /^perish[0-3]$/i.test(v);
      const labels = { Substitute: 'El Sustituto de', Encore: 'Terminó Otra Vez para', Taunt: 'Terminó Mofa para', Confusion: 'Terminó la confusión de', LeechSeed: 'Drenadoras dejó de afectar a', Yawn: 'El efecto de Bostezo terminó para' };
      const itemSource = a.find((part) => /^\[from\] item: /i.test(String(part)));
      const itemName = itemSource ? itemSource.replace(/^\[from\] item: /i, '') : '';
      const itemLabel = itemName ? nm('items', itemName) || itemName : '';
      if (/^confusion$/i.test(v) && itemLabel) push(`La confusión de ${mon(a[0])} desapareció gracias a ${itemLabel}.`, 'good');
      else push(p ? `${who(a[0])} ya no está bajo Canto Mortal.` : `${labels[v.replace(/\s/g, '')] || `Terminó ${v} para`} ${mon(a[0])}.`, 'good');
    }
    else if (k === '-enditem') {
      const item = nm('items', a[1]) || a[1];
      const source = a.find((part) => /^\\[from\\] move: /i.test(String(part)));
      const move = source ? source.replace(/^\\[from\\] move: /i, '') : '';
      push(`${who(a[0])} perdió ${item}${move ? ` por ${nm('moves', move) || move}` : ''}.`, 'good');
    }
    else if (k === '-heal') push(`${who(a[0])} recuperó PS.`);
    else if (k === '-boost' || k === '-unboost') push(`${STAT[a[1]] || a[1]} de ${mon(a[0])} ${k === '-boost' ? 'sube' : 'baja'}.`);
    else if (k === 'cant') push(`${who(a[0])} no puede moverse.`);
    else if (k === 'faint') push(`${mon(a[0])} ${a[0].startsWith('p1') ? 'de tu equipo' : `de ${foe}`} se debilitó.`, 'knockout');
    else if (k === 'turn') push(`— Turno ${a[0]} —`, 'turn');
    else if (['-damage', '-curestatus', '-sethp', 'detailschange', '-formechange'].includes(k)) push('');
    else if (k === 'win') push(`${a[0] === foe ? foe : 'Tú'} ganas el combate.`, 'turn');
  }
  return out;
}
