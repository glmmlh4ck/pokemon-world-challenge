import { describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { animationForMove, loadAnimationCatalog, normalizeAnimationCatalog, playAnimationTimings } from '../src/engine/animations.js';

const root = process.cwd();
const raw = readFileSync(join(root, 'public/animations/animations.json'), 'utf8');
const source = JSON.parse(raw);
const spriteNames = new Set(readdirSync(join(root, 'public/animations/sprites')));
const audioNames = new Set(readdirSync(join(root, 'audio/se')).map((name) => name.toLowerCase()));

describe('integración de animaciones', () => {
  it('el JSON se parsea y cada hoja referenciada existe con su capitalización exacta', () => {
    expect(source).toHaveLength(100);
    const usable = normalizeAnimationCatalog(source);
    expect(usable.some((entry) => entry.id === 31)).toBe(true);
    for (const entry of usable) expect(spriteNames.has(`${entry.animation_name}.png`), entry.animation_name).toBe(true);
  });

  it('ignora registros vacíos o pendientes sin descartar la animación 31', () => {
    const usable = normalizeAnimationCatalog(source);
    expect(usable.some((entry) => entry.id === 31)).toBe(true);
    expect(usable.some((entry) => entry.id >= 42 && entry.id <= 92)).toBe(false);
    expect(normalizeAnimationCatalog(null)).toEqual([]);
    expect(normalizeAnimationCatalog([{ id: 31, name: '', animation_name: '', frames: [] }])).toEqual([]);
  });

  it('los sonidos de timings existen salvo VozSuryaHmm, que se omite de forma segura', () => {
    const missing = [...new Set(source.flatMap((entry) => (entry.timings || []).map((timing) => timing.se?.name).filter(Boolean)))]
      .filter((name) => !['ogg', 'mp3', 'wav'].some((ext) => audioNames.has(`${name}.${ext}`.toLowerCase())));
    expect(missing).toEqual(['VozSuryaHmm']);
  });

  it('resuelve animaciones por movimiento y cae a Impacto si no hay tipo específico', () => {
    const usable = normalizeAnimationCatalog(source);
    expect(animationForMove(usable, 'Flamethrower', 'Fire')?.id).toBe(35);
    expect(animationForMove(usable, 'Terremoto', 'Ground')?.id).toBe(27);
    expect(animationForMove(usable, 'movimiento inventado', 'Fairy')?.id).toBe(31);
    expect(animationForMove([], 'Tackle')).toBeNull();
  });

  it('carga con fallback seguro ante JSON, red o respuestas vacías', async () => {
    await expect(loadAnimationCatalog('./animations/animations.json', async () => ({ ok: true, json: async () => source }))).resolves.toHaveLength(49);
    await expect(loadAnimationCatalog('./animations/animations.json', async () => ({ ok: true, json: async () => null }))).resolves.toEqual([]);
    await expect(loadAnimationCatalog('./animations/animations.json', async () => ({ ok: false }))).resolves.toEqual([]);
    await expect(loadAnimationCatalog('./animations/animations.json', async () => { throw new Error('offline'); })).resolves.toEqual([]);
  });

  it('ignora timings sin sonido y programa solo los sonidos válidos', () => {
    const schedule = vi.fn(() => 123);
    class FakeAudio { play() {} }
    const stop = playAnimationTimings({ timings: [{ frame: 2, se: { name: '', volume: 80, pitch: 100 } }, { frame: 3, se: { name: 'Cut', volume: 80, pitch: 100 } }] }, './', FakeAudio, schedule);
    expect(schedule).toHaveBeenCalledTimes(1);
    expect(schedule.mock.calls[0][1]).toBe(150);
    expect(typeof stop).toBe('function');
  });
});
