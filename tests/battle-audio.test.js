import { describe, it, expect, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { createBattleAudio } from '../src/services/battle-audio.js';
import { getTrainerMusic, BATTLE_MUSIC } from '../src/services/battle-music.js';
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
  it('selecciona temas regionales para entrenadores conocidos', () => {\n    expect(getTrainerMusic({ id: 'cintia' }).id).toBe('dpp-trainer');\n    expect(getTrainerMusic({ id: 'hau' }).id).toBe('sm-rival');\n    expect(getTrainerMusic({ id: 'leon' }).id).toBe('local-default');\n    expect(BATTLE_MUSIC).toHaveLength(20);\n  });\n  it('reproduce el tema seleccionado y mantiene la selección al cambiar el volumen', () => {\n    FakeAudio.instances = [];\n    const audio = createBattleAudio({ baseUrl: '/pwc/', AudioCtor: FakeAudio });\n    const track = getTrainerMusic({ id: 'cintia' });\n    const music = audio.startMusic(track);\n    expect(music.src).toBe(track.url);\n    expect(music.loop).toBe(true);\n    audio.setVolumes({ musicVolume: 0 });\n    audio.setVolumes({ musicVolume: 30 });\n    expect(FakeAudio.instances.at(-1).src).toBe(track.url);\n  });\n  it('reproduce el grito nacional del Pokémon con el volumen elegido', () => {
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
