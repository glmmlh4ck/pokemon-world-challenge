// Reproducción por pasos: parte de la foto anterior al turno y aplica los eventos uno a uno (función pura, testable).
const act = (a) => a.find((p) => p.active) || a[0];
const cp = (p) => ({ ...p, boosts: { ...p.boosts } });
export const snap = (s) => ({ me: cp(act(s.me)), foe: cp(act(s.foe)), fb: Object.fromEntries(s.foe.map((p) => [p.species, p.fainted])) });
const parse = (str, cur) => {
  const [f = '', st = ''] = (str || '').split(' '), m = /^(\d+)(?:\/(\d+))?$/.exec(f);
  return { hp: m ? +m[1] : cur.hp, max: m && m[2] ? +m[2] : cur.max, status: st === 'fnt' ? '' : st };
};
/** fx = [tipo, lado, arg1, arg2] (línea del protocolo). look(side, especie) devuelve datos finales de esa especie (tipos, nivel). */
export function applyFx(D, fx, look) {
  if (!fx) return;
  const [k, who, a1, a2] = fx, side = who && who.startsWith('p1') ? 'me' : 'foe', cur = D[side];
  if (k === 'switch' || k === 'drag') {
    const sp = a1.split(',')[0], info = look(side, sp) || {};
    D[side] = { ...cur, ...info, species: sp, types: info.types || cur.types, ...parse(a2, cur), boosts: {} };
  } else if (k === '-damage' || k === '-heal' || k === '-sethp') { const h = parse(a1, cur); cur.hp = h.hp; cur.max = h.max; if (h.status) cur.status = h.status; }
  else if (k === 'detailschange' || k === '-formechange') { const sp = a1.split(',')[0], info = look(side, sp) || {}; Object.assign(cur, { species: sp, types: info.types || cur.types }); }
  else if (k === '-status') cur.status = a1;
  else if (k === '-curestatus') cur.status = '';
  else if (k === '-boost' || k === '-unboost') cur.boosts[a1] = (cur.boosts[a1] || 0) + (k === '-boost' ? 1 : -1) * +a2;
  else if (k === 'faint') { cur.hp = 0; if (side === 'foe') D.fb[cur.species] = true; }
}
