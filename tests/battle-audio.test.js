import { describe, it, expect, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { createBattleAudio } from '../src/services/battle-audio.js';
import { getRandomBattleMusic, BATTLE_MUSIC } from '../src/services/battle-music.js';
import { playAnimationTimings } from '../src/engine/animations.js';

class FakeAudio {
  static instances = [];
  constructor(src) { this.src = src; this.volume = 1; this.loop = false; this.paused = false; this.play = vi.fn(() => Promise.resolve()); this.pause = vi.fn(() => { this.paused = true; }); FakeAudio.instances.push(this); }
}
describe('audio de batalla', () => {
  it('reproduce música en bucle y aplica el volumen configurado', () => {
    FakeAudio.instances = [];
    const audio = createBattleAudio({ baseUrl: '/pwc/', AudioCtor: FakeAudio });
    audio.setVolumes({ musicVolume: 40, cryVolume: 65 });
    const music = audio.startMusic();
    expect(music.src).toBe('/pwc/audio/battle_music_01-loop.ogg');
    expect(music.loop).toBe(true);
    expect(music.volume).toBeCloseTo(0.4);
    audio.setVolumes({ musicVolume: 20 });
    expect(music.volume).toBeCloseTo(0.2);
    audio.setVolumes({ musicVolume: 0 });
    expect(music.pause).toHaveBeenCalled();
    audio.setVolumes({ musicVolume: 35 });
    expect(FakeAudio.instances.at(-1).volume).toBeCloseTo(0.35);
    audio.stopMusic();
    expect(music.pause).toHaveBeenCalled();
  });
  it('elige canciones aleatorias del catálogo y evita repetir la anterior', () => {
    const first = getRandomBattleMusic(() => 0);
    const second = getRandomBattleMusic(() => 0);
    expect(BATTLE_MUSIC).toHaveLength(20);
    expect(first.url).toMatch(/^https:\/\/play\.pokemonshowdown\.com\/audio\//);
    expect(second.url).toMatch(/^https:\/\/play\.pokemonshowdown\.com\/audio\//);
    expect(second.id).not.toBe(first.id);
  });
  it('reproduce la pista aleatoria y mantiene la selección al cambiar el volumen', () => {
    FakeAudio.instances = [];
    const audio = createBattleAudio({ baseUrl: '/pwc/', AudioCtor: FakeAudio });
    const track = getRandomBattleMusic();
    const music = audio.startMusic(track);
    expect(music.src).toBe(track.url);
    expect(music.loop).toBe(true);
    audio.setVolumes({ musicVolume: 0 });
    audio.setVolumes({ musicVolume: 30 });
    expect(FakeAudio.instances.at(-1).src).toBe(track.url);
  });
  it('reproduce el grito nacional del Pokémon con el volumen elegido', () => {
    FakeAudio.instances = [];
    const audio = createBattleAudio({ baseUrl: './', AudioCtor: FakeAudio });
    audio.setVolumes({ cryVolume: 80 });
    const cry = audio.playCry(25);
    expect(cry.src).toBe('./audio/se/Cries/025Cry.ogg');
    expect(cry.volume).toBeCloseTo(0.8);
    expect(cry.play).toHaveBeenCalled();
  });
  it('no inicia sonidos con volumen cero ni acepta números inválidos', () => {
    FakeAudio.instances = [];
    const audio = createBattleAudio({ AudioCtor: FakeAudio });
    audio.setVolumes({ musicVolume: 0, cryVolume: 0 });
    expect(audio.startMusic()).toBeNull();
    expect(audio.playCry(0)).toBeNull();
    expect(FakeAudio.instances).toHaveLength(0);
  });
});

it('incluye la pista musical y los gritos de ejemplo en los recursos locales', () => {
  expect(existsSync(new URL('../public/audio/battle_music_01-loop.ogg', import.meta.url))).toBe(true);
  expect(existsSync(new URL('../audio/se/Cries/025Cry.ogg', import.meta.url))).toBe(true);
});

it('aplica el volumen general a los efectos de movimientos', () => {
  FakeAudio.instances = [];
  playAnimationTimings({ timings: [{ frame: 0, se: { name: 'Impact', volume: 80 } }] }, './', FakeAudio, (fn) => { fn(); return 1; }, () => 50);
  expect(FakeAudio.instances[0].volume).toBeCloseTo(0.4);
  expect(FakeAudio.instances[0].src).toBe('./audio/se/Impact.ogg');
});

it('prueba MP3 y nombres alternativos cuando el OGG estándar no existe', () => {
  FakeAudio.instances = [];
  const audio = createBattleAudio({ baseUrl: './', AudioCtor: FakeAudio });
  const meltan = audio.playCry(808);
  expect(meltan.src).toBe('./audio/se/Cries/808Cry.ogg');
  meltan.onerror();
  expect(FakeAudio.instances.at(-1).src).toBe('./audio/se/Cries/808Cry.mp3');
  const ogerpon = audio.playCry(1005);
  ogerpon.onerror();
  ogerpon.onerror();
  ogerpon.onerror();
  expect(FakeAudio.instances.at(-1).src).toBe('./audio/se/Cries/1005.ogg');
});
