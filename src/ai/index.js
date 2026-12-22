// Capa de IA: NO importa @pkmn/sim. Recibe una vista ya preparada por el motor (ver engine/index.js).
export const LEVELS = [
  { id: 1, noise: 2 }, { id: 2, noise: 1 }, { id: 3, noise: 0.6, sw: true },
  { id: 4, noise: 0.3, sw: true }, { id: 5, noise: 0.12, sw: true }, { id: 6, noise: 0.03, sw: true, priv: true },
];
const top = (xs, f) => xs.reduce((a, x) => (f(x) > f(a) ? x : a));
export function decide(v, L) {
  if (v.forced) return `switch ${top(v.switches, (s) => s.score - s.incoming).slot}`;
  const mv = v.moves.filter((m) => !m.disabled);
  const viable = mv.filter((m) => m.score > 0);
  const winning = viable.filter((m) => m.ko);
  if (winning.length) return `move ${top(winning, (m) => m.score + (m.priority || 0) * 25).slot}`;
  const bestSw = v.switches.length && v.canSwitch && !v.lastPokemon ? top(v.switches, (s) => s.score - s.incoming) : null;
  // Incluso en Novato, la aleatoriedad nunca debe elegir un ataque que sabemos
  // que no afecta al rival (por ejemplo, Tierra contra Globo Helio).
  if (!viable.length && bestSw) return `switch ${bestSw.slot}`;
  const choices = viable.length ? viable : mv;
  const pick = choices.length ? top(choices, (m) => m.score * (1 + L.noise * (Math.random() - 0.5)) + Math.random()) : null;
  if (L.id === 1 && viable.length) return `move ${viable[Math.floor(Math.random() * viable.length)].slot}`;
  if (L.sw && bestSw && (!pick || (pick.score < 25 && bestSw.score > 60) || (L.priv && v.activeIncoming > 1.5 * bestSw.incoming + 60))) return `switch ${bestSw.slot}`;
  return pick ? `move ${pick.slot}` : 'default';
}
