import { nm } from '../i18n/index.js';
const ST = { brn: 'quemado', par: 'paralizado', slp: 'dormido', frz: 'congelado', psn: 'envenenado', tox: 'gravemente envenenado' };
const STAT = { atk: 'Ataque', def: 'Defensa', spa: 'At. Esp.', spd: 'Def. Esp.', spe: 'Velocidad', accuracy: 'Precisión', evasion: 'Evasión' };
const ABILITIES = {
  intimidate: 'Intimidación', drought: 'Sequía', drizzle: 'Llovizna', sandstream: 'Chorro Arena',
  snowwarning: 'Nevada', drizzle: 'Llovizna', drought: 'Sequía', electicsurge: 'Electrogénesis',
  electricsurge: 'Electrogénesis', grassysurge: 'Herbogénesis', psychicsurge: 'Psicogénesis',
  stanceswitch: 'Cambio Táctico', stancechange: 'Cambio Táctico', protosynthesis: 'Paleosíntesis',
  quarkdrive: 'Carga Cuark', speedboost: 'Impulso', download: 'Descarga', trace: 'Rastro',
  protean: 'Mutatipo', libero: 'Líbero', orichalcumpulse: 'Pulso Oricalco', hadronengine: 'Motor Hadrónico',
  stormdrain: 'Colector', sapsipper: 'Herbívoro', moldbreaker: 'Rompemoldes', defiant: 'Competitivo',
  competitive: 'Tenacidad', regenerator: 'Regeneración', naturalcure: 'Cura Natural', multiscale: 'Compensación',
  static: 'Electricidad Estática', flamebody: 'Cuerpo Llama', roughskin: 'Piel Tosca', ironbarbs: 'Punta Acero',
  magicbounce: 'Espejo Mágico', magicguard: 'Muro Mágico', unaware: 'Ignorante', sturdy: 'Robustez',
  disguise: 'Disfraz', imposter: 'Impostor', prankster: 'Bromista', toxicchain: 'Cadena Tóxica',
  frisk: 'Cacheo', pressure: 'Presión', battlebond: 'Fuerte Afecto', flashfire: 'Absorbe Fuego',
  waterabsorb: 'Absorbe Agua', voltabsorb: 'Absorbe Electricidad', levitate: 'Levitación',
};
const abilityLabel = (value) => {
  const raw = String(value || '').replace(/^ability: /i, '').trim();
  return ABILITIES[raw.toLowerCase().replace(/[^a-z]/g, '')] || raw;
};
const weatherLabel = (value) => ({
  raindance: 'lluvia', primordialsea: 'lluvia torrencial', sunnyday: 'sol', desolateland: 'sol abrasador',
  sandstorm: 'tormenta de arena', hail: 'granizo', snow: 'nieve', snowscape: 'nieve', deltastream: 'vientos fuertes',
  none: 'el clima normal',
}[String(value || '').toLowerCase().replace(/[^a-z]/g, '')] || value);
const condition = (value) => {
  const match = /^(\d+)\/(\d+)/.exec(String(value || ''));
  return match ? { hp: +match[1], max: +match[2] } : null;
};
/** Traduce el protocolo de Showdown y calcula el daño directo acumulado de cada movimiento. */
export function translate(lines, foe, initialState = null) {
  const normalized = [];
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (line.startsWith('|split|')) {
      line = line.slice(7) === 'p1' ? lines[i + 1] : lines[i + 2];
      i += 2;
    }
    normalized.push(line);
  }

  // Precalcula el porcentaje real perdido por el objetivo, sumando todos los impactos.
  const hp = new Map(), damageByMove = new Map();
  if (initialState) {
    for (const [side, prefix] of [['me', 'p1a: '], ['foe', 'p2a: ']]) {
      const active = initialState[side]?.find((p) => p.active) || initialState[side]?.[0];
      if (active) hp.set(prefix + active.name, { hp: active.hp, max: active.max });
    }
  }
  let activeMove = null;
  const hitsByMove = new Map();
  for (let i = 0; i < normalized.length; i++) {
    const [, kind, ...a] = normalized[i].split('|');
    if (kind === 'switch' || kind === 'drag') {
      const current = condition(a[2]);
      if (current) hp.set(a[0], current);
      activeMove = null;
    } else if (kind === 'move') {
      activeMove = { target: a[2], line: i, damage: 0, max: hp.get(a[2])?.max || 0 };
    } else if (kind === '-hitcount' && activeMove) {
      hitsByMove.set(activeMove.line, Math.max(1, Math.min(10, Number(a[1]) || 1)));
      activeMove = null;
    } else if (kind === '-damage') {
      const current = condition(a[1]);
      const source = a.slice(2).join('|');
      if (current) {
        const previous = hp.get(a[0]);
        if (activeMove && activeMove.target === a[0] && previous && !/\[from\]/i.test(source)) {
          activeMove.damage += Math.max(0, previous.hp - current.hp);
          activeMove.max = current.max || previous.max;
          damageByMove.set(activeMove.line, activeMove.max ? Math.round(activeMove.damage * 100 / activeMove.max) : 0);
        }
        hp.set(a[0], current);
      }
    } else if (kind === '-heal' || kind === '-sethp') {
      const current = condition(a[1]);
      if (current) hp.set(a[0], current);
    } else if (kind === 'turn' || kind === 'upkeep') {
      activeMove = null;
    }
  }

  const out = [], activeAbilities = new Set();
  for (let i = 0; i < normalized.length; i++) {
    const l = normalized[i];
    const [, k, ...a] = l.split('|');
    const who = (s = '') => (s.startsWith('p1') ? 'Tu ' : `${foe}: `) + s.replace(/^p\d[a-z]?: /, '');
    const mon = (s = '') => nm('species', s.replace(/^p\d[a-z]?: /, ''));
    const fx = [k, ...a], push = (txt, cls = '') => out.push({ txt, cls, fx });
    if (k === 'switch' || k === 'drag') push(`${a[0].startsWith('p1') ? 'Tú sacas' : `${foe} saca`} a ${nm('species', a[1].split(',')[0])}.`, 'sw');
    else if (k === 'move') {
      const actor = a[0].replace(/^p\d[a-z]?: /, '');
      const owner = a[0].startsWith('p1') ? 'tu equipo' : foe;
      const damage = damageByMove.get(i);
      push(`${actor} de ${owner} usó ${nm('moves', a[1])}.${damage ? ` Quitó un ${damage}% de PS.` : ''}`, a[0].startsWith('p1') ? 'player-action' : 'rival-action');
      out[out.length - 1].hits = hitsByMove.get(i) || 1;
    }
    else if (k === '-supereffective') push('¡Es muy eficaz!', 'good');
    else if (k === '-resisted') push('No es muy eficaz…');
    else if (k === '-immune') push(`No afecta a ${mon(a[0])}…`);
    else if (k === '-crit') push('¡Golpe crítico!', 'critical');
    else if (k === '-miss') push(`${who(a[0])} falló.`);
    else if (k === '-status') push(`${who(a[0])} está ${ST[a[1]] || a[1]}.`);
    else if (k === '-ability') push(`¡Se activa ${abilityLabel(a[1])} de ${mon(a[0])}!`, 'ability');
    else if (k === '-formechange') {
      const source = a.find((part) => /^\[from\] ability: /i.test(String(part)));
      if (source) push(`¡${abilityLabel(source.replace(/^\[from\] /i, ''))} cambia la forma de ${mon(a[0])}!`, 'ability');
      else push(`${mon(a[0])} cambia de forma.`, 'sw');
    }
    else if (k === '-activate') {
      const ability = String(a[1] || '').replace(/^ability: /i, '').toLowerCase().replace(/\s/g, '');
      if (['protosynthesis', 'quarkdrive'].includes(ability)) activeAbilities.add(`${a[0]}|${ability}`);
      const raw = String(a[1] || '');
      if (/^ability: /i.test(raw)) {
        const label = abilityLabel(raw);
        push(`¡Se activa ${label} de ${mon(a[0])}!`, 'ability');
      }
    } else if (k === '-weather') {
      const weather = String(a[0] || '');
      const source = a.find((part) => /^\[from\] ability: /i.test(String(part)));
      const sourceName = source ? abilityLabel(source.replace(/^\[from\] /i, '')) : '';
      const owner = a.find((part) => /^\[of\] /i.test(String(part)));
      const sourceMon = owner ? mon(owner.replace(/^\[of\] /i, '')) : '';
      push(sourceName ? `${sourceName} de ${sourceMon} provoca ${weatherLabel(weather)}.` : `El clima cambia: ${weatherLabel(weather)}.`, 'weather');
    } else if (k === '-fieldstart' || k === '-fieldend') {
      const field = String(a[0] || '').replace(/^move: /i, '');
      const start = k === '-fieldstart';
      const label = field.replace(/ Terrain$/i, '');
      const terrainNames = { Electric: 'Campo eléctrico', Grassy: 'Campo de hierba', Psychic: 'Campo psíquico', Misty: 'Campo de niebla' };
      push(start ? `¡Se activa ${terrainNames[label] || field}!` : `Terminó ${terrainNames[label] || field}.`, 'weather');
    } else if (k === '-sidestart' || k === '-sideend') {
      const field = String(a[1] || '').replace(/^move: /i, '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const labels = { reflect: 'Reflejo', lightscreen: 'Pantalla de Luz', auroraveil: 'Velo Aurora', safeguard: 'Salvaguarda', mist: 'Neblina', tailwind: 'Viento Afín', wideguard: 'Vastaguardia', quickguard: 'Anticipo', craftyshield: 'Truco Defensa', matblock: 'Velo Defensa' };
      const label = labels[field] || String(a[1] || '').replace(/^move: /i, '');
      push(k === '-sidestart' ? `${label} protege el campo de ${a[0].startsWith('p1') ? 'tu equipo' : foe}.` : `El efecto de ${label} terminó en el campo de ${a[0].startsWith('p1') ? 'tu equipo' : foe}.`, 'weather');
    } else if (k === '-start') {
      const ability = String(a[1] || '').match(/^ability: (Protosynthesis|Quark Drive)$/i);
      if (ability) activeAbilities.add(`${a[0]}|${ability[1].toLowerCase().replace(/\s/g, '')}`);
      const v = String(a[1] || '').replace(/^move: /, ''), p = /^perish([0-3])$/i.exec(v);
      const labels = { Substitute: 'creó un Sustituto.', Encore: 'ha quedado bajo el efecto de Otra Vez (3 turnos).', Taunt: 'ha quedado afectado por Mofa.', Confusion: 'está confundido.', LeechSeed: 'ha sido alcanzado por Drenadoras.', Yawn: 'se está quedando dormido.', Disable: 'tiene un movimiento anulado.', Torment: 'está bajo Tormento.', Nightmare: 'está sufriendo Pesadilla.', Attract: 'está enamorado.' };
      push(p ? `${who(a[0])} tiene ${p[1]} turnos de Canto Mortal.` : `${who(a[0])} ${labels[v.replace(/\s/g, '')] || `está bajo el efecto de ${v}.`}`, 'sw');
    } else if (k === '-end') {
      const ability = String(a[1] || '').replace(/^ability: /i, '').toLowerCase().replace(/\s/g, '');
      if (['protosynthesis', 'quarkdrive'].includes(ability)) {
        const key = `${a[0]}|${ability}`;
        if (activeAbilities.delete(key)) push(`Terminó la activación de ${ability === 'protosynthesis' ? 'Paleosíntesis' : 'Carga Cuark'} para ${mon(a[0])}.`, 'good');
        else push('');
        continue;
      }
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
      const source = a.find((part) => /^\[from\] move: /i.test(String(part)));
      const move = source ? source.replace(/^\[from\] move: /i, '') : '';
      const consumed = a.some((part) => /^\[eat\]$/i.test(String(part))) || a.some((part) => /^\[from\] item:/i.test(String(part)));
      push(consumed ? `${who(a[0])} consumió ${item}.` : `${who(a[0])} perdió ${item}${move ? ` por ${nm('moves', move) || move}` : ''}.`, 'good');
    }
    else if (k === '-heal') push(`${who(a[0])} recuperó PS.`);
    else if (k === '-boost' || k === '-unboost') {
      const source = a.find((part) => /^\[from\] ability: /i.test(String(part)));
      const reason = source ? ` por ${abilityLabel(source.replace(/^\[from\] /i, ''))}` : '';
      const amount = Math.abs(Number(a[2]) || 1);
      push(`${STAT[a[1]] || a[1]} de ${mon(a[0])} ${k === '-boost' ? 'sube' : 'baja'} ${amount} nivel(es)${reason}.`, k === '-unboost' ? 'bad' : 'good');
    }
    else if (k === 'cant') push(`${who(a[0])} no puede moverse.`);
    else if (k === 'faint') push(`${mon(a[0])} ${a[0].startsWith('p1') ? 'de tu equipo' : `de ${foe}`} se debilitó.`, 'knockout');
    else if (k === 'turn') push(`— Turno ${a[0]} —`, 'turn');
    else if (['-damage', '-curestatus', '-sethp', 'detailschange', '-formechange', '-transform'].includes(k)) push('');
    else if (k === 'win') push(`${a[0] === foe ? foe : 'Tú'} ganas el combate.`, 'turn');
  }
  return out;
}
