import { describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { animationForMove, loadAnimationCatalog, normalizeAnimationCatalog, playAnimationTimings, playSpriteAnimation, readAnimationCell, ANIMATION_FRAME_MS } from '../src/engine/animations.js';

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
    expect(animationForMove(usable, 'movimiento inventado', 'Normal')?.id).toBe(31);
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
    expect(schedule.mock.calls[0][1]).toBe(ANIMATION_FRAME_MS * 3);
    expect(typeof stop).toBe('function');
  });
  it('lee correctamente las celdas serializadas por columnas', () => {
    const cell = readAnimationCell({
      cell_max: 2,
      cell_data: { data: [0, 1, -21, 11, -43, 13, 122, 102, 8, 8, 0, 0, 255, 150, 1, 1] }
    }, 1);
    expect(cell).toEqual({ pattern: 1, x: 11, y: 13, zoom: 102, angle: 8, mirror: false, opacity: 150, blend: 1 });
    expect(readAnimationCell({ cell_max: 1, cell_data: { data: [-1, 0, 0, 100, 0, 0, 255, 0] } }, 0)).toBeNull();
  });

  it('dibuja el fotograma real de la hoja PNG en el canvas', () => {
    const drawImage = vi.fn();
    const ctx = { setTransform: vi.fn(), clearRect: vi.fn(), save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(), scale: vi.fn(), drawImage };
    const canvas = { width: 0, height: 0, getContext: () => ctx, getBoundingClientRect: () => ({ width: 400, height: 200 }) };
    let loadedImage;
    class FakeImage {
      naturalWidth = 960;
      naturalHeight = 384;
      set src(value) { this.url = value; }
      constructor() { loadedImage = this; }
    }
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const stop = playSpriteAnimation(canvas, {
      animation_name: '003-Attack01', position: 1,
      frames: [{ cell_max: 1, cell_data: { data: [1, -21, -43, 102, 0, 0, 255, 0] } }]
    }, '/assets/animations/sprites/', 'me', FakeImage);
    loadedImage.onload();
    expect(loadedImage.url).toBe('/assets/animations/sprites/003-Attack01.png');
    expect(drawImage).toHaveBeenCalled();
    expect(drawImage.mock.calls[0].slice(1, 5)).toEqual([192, 0, 192, 192]);
    stop();
    vi.unstubAllGlobals();
  });

});
