// Capa de IA: NO importa @pkmn/sim. Recibe una vista ya preparada por el motor (ver engine/index.js).
export const LEVELS = [
  { id: 1, noise: 2 }, { id: 2, noise: 1 }, { id: 3, noise: 0.6, sw: true },
  { id: 4, noise: 0.3, sw: true }, { id: 5, noise: 0.12, sw: true }, { id: 6, noise: 0.03, sw: true, priv: true },
];
const top = (xs, f) => xs.reduce((a, x) => (f(x) > f(a) ? x : a));
export function decide(v, L) {
  if (v.forced) return `switch ${top(v.switches, (s) => s.score - s.incoming).slot}`;
  const mv = v.moves.filter((m) => !m.disabled);
  const bestSw = v.switches.length && v.canSwitch ? top(v.switches, (s) => s.score - s.incoming) : null;
  const pick = mv.length ? top(mv, (m) => m.score * (1 + L.noise * (Math.random() - 0.5)) + Math.random()) : null;
  if (L.id === 1 && pick) return `move ${mv[Math.floor(Math.random() * mv.length)].slot}`;
  if (L.sw && bestSw && (!pick || (pick.score < 25 && bestSw.score > 60) || (L.priv && v.activeIncoming > 1.5 * bestSw.incoming + 60))) return `switch ${bestSw.slot}`;
  return pick ? `move ${pick.slot}` : 'default';
}
