import { TRAINERS } from '../data/trainers/index.js';

// El día se calcula siempre en la zona horaria peninsular española.
export function madridDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function hash(value) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function dailySeed(dateKey) {
  let state = hash(`pwc-daily-team:${dateKey}`);
  const seed = [];
  for (let i = 0; i < 4; i++) {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    seed.push(state >>> 0);
  }
  return seed;
}

export function getDailyChallenge(now = new Date()) {
  const dateKey = madridDateKey(now);
  const eligible = TRAINERS.filter((trainer) => trainer.id !== 'prueba-animaciones' && trainer.gen9?.normal?.length === 6);
  const trainer = eligible[hash(`pwc-daily-trainer:${dateKey}`) % eligible.length];
  return { dateKey, trainer, teamSeed: dailySeed(dateKey), difficulty: 3, reward: 35 };
}

export function millisecondsUntilMadridReset(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
  const localAsUtc = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second);
  const offset = localAsUtc - Math.floor(now.getTime() / 1000) * 1000;
  const nextLocalMidnightUtc = Date.UTC(values.year, values.month - 1, values.day + 1);
  return Math.max(0, nextLocalMidnightUtc - offset - now.getTime());
}
