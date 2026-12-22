// Reproducción por pasos: parte de la foto anterior al turno y aplica los eventos uno a uno (función pura, testable).
const act = (a) => a.find((p) => p.active) || a[0];
const cp = (p) => ({ ...p, boosts: { ...p.boosts }, volatiles: { ...(p.volatiles || {}) } });
export const snap = (s) => ({ turn: s.turn || 0, weather: s.weather || '', terrain: s.terrain || '', sideConditions: { me: (s.sideConditions?.me || []).map((x) => ({ ...x })), foe: (s.sideConditions?.foe || []).map((x) => ({ ...x })) }, me: cp(act(s.me)), foe: cp(act(s.foe)), fb: Object.fromEntries(s.foe.map((p) => [p.species, p.fainted])) });
const parse = (str, cur) => {
  const [f = '', st = ''] = (str || '').split(' '), m = /^(\d+)(?:\/(\d+))?$/.exec(f);
  return { hp: m ? +m[1] : cur.hp, max: m && m[2] ? +m[2] : cur.max, status: st === 'fnt' ? '' : st };
};
/** fx = [tipo, lado, arg1, arg2] (línea del protocolo). look(side, especie) devuelve datos finales de esa especie (tipos, nivel). */
export function applyFx(D, fx, look) {
  if (!fx) return;
  const [k, who, a1, a2] = fx;
  if (k === '-weather') { D.weather = String(who || '').toLowerCase() === 'none' ? '' : who || ''; return; }
  if (k === '-fieldstart') {
    const field = String(who || '').replace(/^move: /i, '');
    if (/terrain$/i.test(field)) D.terrain = field.replace(/ terrain$/i, '');
    return;
  }
  if (k === '-fieldend') { D.terrain = ''; return; }
  if (k === '-sidestart' || k === '-sideend') {
    const side = String(who || '').startsWith('p1') ? 'me' : 'foe';
    const id = String(a1 || '').replace(/^move: /i, '').toLowerCase().replace(/[^a-z0-9]/g, '');
    D.sideConditions ||= { me: [], foe: [] };
    D.sideConditions[side] ||= [];
    if (k === '-sidestart') {
      if (!D.sideConditions[side].some((entry) => entry.id === id)) D.sideConditions[side].push({ id, turns: 0 });
    } else {
      D.sideConditions[side] = D.sideConditions[side].filter((entry) => entry.id !== id);
    }
    return;
  }
  if (k === 'turn') {
    D.turn = +(a1 || D.turn + 1);
    for (const side of ['me', 'foe']) for (const [id, v] of Object.entries(D[side].volatiles || {})) {
      if (v.turns > 0) { v.turns -= 1; if (v.count > 0) v.count -= 1; if (!v.turns) delete D[side].volatiles[id]; }
    }
    return;
  }
  const side = who && who.startsWith('p1') ? 'me' : 'foe', cur = D[side];
  cur.volatiles ||= {};
  if (k === 'switch' || k === 'drag') {
    const sp = a1.split(',')[0], info = look(side, sp) || {};
    D[side] = { ...cur, ...info, species: sp, types: info.types || cur.types, ...parse(a2, { ...cur, status: info.status || '' }), fainted: false, active: true, boosts: {}, volatiles: {} };
  } else if (k === '-damage' || k === '-heal' || k === '-sethp') { const h = parse(a1, cur); cur.hp = h.hp; cur.max = h.max; if (h.status) cur.status = h.status; }
  else if (k === 'detailschange' || k === '-formechange') { const sp = a1.split(',')[0], info = look(side, sp) || {}; Object.assign(cur, { species: sp, types: info.types || cur.types }); }
  else if (k === '-transform') {
    const targetSide = String(a1 || '').startsWith('p1') ? 'me' : 'foe';
    const sp = String(a1 || '').replace(/^p\d[a-z]?:\s*/, '').split(',')[0];
    const info = look(targetSide, sp) || {};
    Object.assign(cur, { species: sp, types: info.types || cur.types, ability: info.ability || cur.ability, moves: info.moves || cur.moves, stats: info.stats || cur.stats });
  }
  else if (k === '-status') cur.status = a1;
  else if (k === '-curestatus') cur.status = '';
  else if (k === '-start') {
    const label = String(a1 || '').replace(/^move: /, ''), perish = /^perish([0-3])$/i.exec(label);
    const id = perish ? 'perish' : label.toLowerCase().replace(/[^a-z0-9]/g, '');
    cur.volatiles[id] = { label: perish ? 'Canto Mortal' : label, turns: perish ? +perish[1] : (/^encore$/i.test(label) ? 3 : 0), count: perish ? +perish[1] : 0, ...(id === 'confusion' ? { startedTurn: D.turn || 0 } : {}) };
  } else if (k === '-end') {
    const label = String(a1 || '').replace(/^move: /, ''), perish = /^perish[0-3]$/i.test(label);
    const id = perish ? 'perish' : label.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (id === 'confusion' && cur.volatiles.confusion?.startedTurn === (D.turn || 0) && !/\[from\] item:/i.test(String(a2 || ''))) return;
    delete cur.volatiles[id];
  } else if (k === '-enditem') {
    cur.removedItem = a1 || cur.item || '';
    cur.item = '';
  }
  else if (k === '-boost' || k === '-unboost') cur.boosts[a1] = (cur.boosts[a1] || 0) + (k === '-boost' ? 1 : -1) * +a2;
  else if (k === 'faint') {
    cur.hp = 0;
    cur.fainted = true;
    if (side === 'foe') D.fb[cur.species] = true;
  }
}
