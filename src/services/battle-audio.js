// Audio de combate: los recursos propios se sirven desde el proyecto; la música puede
// usar una pista alojada por Pokémon Showdown y conserva una pista local de respaldo.
export function createBattleAudio({ baseUrl = './', AudioCtor = globalThis.Audio } = {}) {
  let music = null, musicRequested = false, requestedTrack = null;
  const cries = new Set();
  let musicVolume = 25, cryVolume = 75;
  const url = (path) => `${String(baseUrl).replace(/\/?$/, '/')}${path}`;
  const play = (audio) => {
    try { const result = audio.play(); if (result && typeof result.catch === 'function') result.catch(() => {}); }
    catch { /* El navegador puede bloquear audio o no tener salida disponible. */ }
    return audio;
  };
  const make = (src, volume) => {
    if (!AudioCtor) return null;
    const audio = new AudioCtor(src);
    audio.volume = Math.max(0, Math.min(1, volume / 100));
    return audio;
  };
  const pauseMusic = () => {
    if (!music) return;
    try { music.pause(); music.currentTime = 0; } catch { /* */ }
    music = null;
  };
  const stopMusic = () => { musicRequested = false; requestedTrack = null; pauseMusic(); };
  const startMusic = (track = null) => {
    musicRequested = true; requestedTrack = track || null; pauseMusic();
    if (musicVolume <= 0) return null;
    const fallback = url('audio/battle_music_01-loop.ogg');
    music = make(requestedTrack?.url || fallback, musicVolume);
    if (!music) return null;
    music.loop = true;
    if (requestedTrack?.url) music.onerror = () => {
      if (!musicRequested) return;
      pauseMusic();
      music = make(fallback, musicVolume);
      if (music) { music.loop = true; play(music); }
    };
    return play(music);
  };
  const playCry = (nationalDexNumber) => {
    const number = Number(nationalDexNumber);
    if (!Number.isInteger(number) || number < 1 || cryVolume <= 0) return null;
    const stem = `audio/se/Cries/${String(number).padStart(3, '0')}Cry`;
    const candidates = [`${stem}.ogg`, `${stem}.mp3`, `${stem}.wav`,
      `audio/se/Cries/${number}.ogg`, `audio/se/Cries/${number}.mp3`, `audio/se/Cries/${number}.wav`];
    let index = 0;
    const playNext = () => {
      if (index >= candidates.length) return null;
      const current = make(url(candidates[index++]), cryVolume);
      if (!current) return null;
      cries.add(current);
      current.onended = () => cries.delete(current);
      current.onerror = () => { cries.delete(current); playNext(); };
      return play(current);
    };
    return playNext();
  };
  const setVolumes = (settings = {}) => {
    if (Number.isFinite(Number(settings.musicVolume))) musicVolume = Math.max(0, Math.min(100, Number(settings.musicVolume)));
    if (Number.isFinite(Number(settings.cryVolume))) cryVolume = Math.max(0, Math.min(100, Number(settings.cryVolume)));
    if (music) {
      if (musicVolume <= 0) pauseMusic();
      else music.volume = musicVolume / 100;
    } else if (musicRequested && musicVolume > 0) startMusic(requestedTrack);
    for (const cry of cries) cry.volume = cryVolume / 100;
  };
  return { startMusic, stopMusic, playCry, setVolumes };
}
