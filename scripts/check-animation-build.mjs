import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
const animationsPath = join(dist, 'animations', 'animations.json');
const audioPath = join(dist, 'audio', 'se');
const sheetsPath = join(dist, 'animations', 'sprites');
if (!existsSync(animationsPath)) throw new Error('Falta dist/animations/animations.json');
if (!existsSync(audioPath)) throw new Error('Falta dist/audio/se (el workflow debe copiar audio/se)');
if (!existsSync(sheetsPath)) throw new Error('Faltan las hojas de animación en dist/animations/sprites');
const animations = JSON.parse(readFileSync(animationsPath, 'utf8'));
const sheets = new Set(readdirSync(sheetsPath));
const missingSheets = [...new Set(animations.map((a) => a.animation_name).filter(Boolean))]
  .filter((name) => !sheets.has(`${name}.png`));
if (missingSheets.length) throw new Error(`Hojas de animación ausentes: ${missingSheets.join(', ')}`);
const soundFiles = new Set(readdirSync(audioPath).map((name) => name.toLowerCase()));
const missingSounds = [...new Set(animations.flatMap((a) => (a.timings || []).map((t) => t.se?.name).filter(Boolean)))]
  .filter((name) => !['ogg', 'mp3', 'wav'].some((ext) => soundFiles.has(`${name}.${ext}`.toLowerCase())));
console.log(`Assets de animación publicados: ${animations.length} registros JSON, ${sheets.size} hojas, ${soundFiles.size} sonidos.`);
console.log(`Sonidos referenciados sin archivo: ${missingSounds.length ? missingSounds.join(', ') : 'ninguno'}`);
if (missingSounds.some((name) => name !== 'VozSuryaHmm')) throw new Error('Hay sonidos referenciados que faltan.');

const musicPath = join(dist, 'audio', 'battle_music_01-loop.ogg');
if (!existsSync(musicPath)) throw new Error('Falta la música de batalla en dist/audio/battle_music_01-loop.ogg');
