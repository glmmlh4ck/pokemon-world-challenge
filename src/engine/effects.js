// Texto en español del efecto de un movimiento, a partir de sus datos (función pura, sin importar el simulador).
const ST = { brn: 'quemar', par: 'paralizar', psn: 'envenenar', tox: 'envenenar gravemente', slp: 'dormir', frz: 'congelar' };
const VO = { flinch: 'hacer retroceder', confusion: 'confundir' };
const NM = { atk: 'el Ataque', def: 'la Defensa', spa: 'el At. Esp.', spd: 'la Def. Esp.', spe: 'la Velocidad', accuracy: 'la Precisión', evasion: 'la Evasión' };
const bo = (b, who) => Object.entries(b).map(([k, n]) => `${n > 0 ? 'subir' : 'bajar'} ${NM[k] || k} ${who}`).join(' y ');
const SPECIAL = ['onHit', 'onAfterHit', 'volatileStatus', 'sideCondition', 'weather', 'terrain', 'pseudoWeather', 'status', 'forceSwitch', 'selfSwitch', 'ohko', 'damage', 'damageCallback', 'basePowerCallback', 'onModifyMove', 'onTryHit', 'heal', 'selfdestruct', 'multihit', 'self'];
export function effectText(m) {
  const out = [];
  for (const s of m.secondaries || (m.secondary ? [m.secondary] : [])) {
    const c = s.chance ? `${s.chance} % de ` : '';
    if (s.status) out.push(c + ST[s.status]);
    else if (s.volatileStatus && VO[s.volatileStatus]) out.push(c + VO[s.volatileStatus]);
    else if (s.boosts) out.push(c + bo(s.boosts, 'del rival'));
    else if (s.self?.boosts) out.push(c + bo(s.self.boosts, 'del usuario'));
  }
  if (m.self?.boosts) out.push(bo(m.self.boosts, 'del usuario'));
  if (m.category === 'Status' && m.boosts) out.push(bo(m.boosts, m.target === 'self' ? 'del usuario' : 'del rival'));
  if (m.drain) out.push(`recupera ${Math.round((100 * m.drain[0]) / m.drain[1])} % del daño`);
  if (m.recoil) out.push(`retroceso de ${Math.round((100 * m.recoil[0]) / m.recoil[1])} % del daño`);
  if (m.priority > 0) out.push(`prioridad +${m.priority}`);
  if (m.multihit) out.push('golpea varias veces');
  if (!out.length && m.category !== 'Status' && !SPECIAL.some((k) => m[k])) return 'Solo hace daño.';
  return out.length ? out.join('; ').replace(/^./, (c) => c.toUpperCase()) + '.' : '';
}
