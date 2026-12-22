// Catálogo de animaciones exportado desde RPG Maker. Los datos incompletos se ignoran
// sin bloquear el combate; el efecto CSS existente sigue siendo el fallback visual.
export function normalizeAnimationCatalog(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((entry) =>
    entry && Number.isInteger(entry.id) &&
    typeof entry.name === 'string' && entry.name.trim() &&
    typeof entry.animation_name === 'string' && entry.animation_name.trim() &&
    Number(entry.frame_max) > 0 && Array.isArray(entry.frames) &&
    entry.frames.some((frame) => Number(frame?.cell_max) > 0 && Array.isArray(frame?.cell_data?.data))
  );
}

export async function loadAnimationCatalog(url, fetcher = globalThis.fetch) {
  if (typeof fetcher !== 'function') return [];
  try {
    const response = await fetcher(url);
    if (!response?.ok) return [];
    return normalizeAnimationCatalog(await response.json());
  } catch {
    return [];
  }
}

const TYPE_ANIMATION = {
  Fire: 35, Water: 33, Electric: 24, Dark: 11, Ghost: 11,
  Psychic: 14, Ground: 27, Poison: 29, Ice: 36,
};
const normalize = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export function animationForMove(catalog, moveName, type = 'Normal') {
  if (!Array.isArray(catalog) || !catalog.length) return null;
  const move = normalize(moveName);
  const preferred = ({
    explosion: 8, selfdestruct: 8, mindblown: 8,
    swordsdance: 14, calm mind: 14, recover: 15, roost: 15,
    transform: 17, cut: 19, smokescreen: 23, protect: 32,
    megavolution: 34, flamethrower: 35, fireblast: 35,
    blizzard: 36, icebeam: 36, thunder: 10, thunderbolt: 10,
    earthquake: 27, surf: 33, hydropump: 33,
  })[move] || TYPE_ANIMATION[type] || 31;
  return catalog.find((entry) => entry.id === preferred) || catalog.find((entry) => entry.id === 31) || null;
}

// RPG Maker XP expresa los tiempos en frames de 20 fps. Se prueba OGG, MP3 y WAV
// porque el repositorio contiene mezclas de formatos y GitHub Pages distingue mayúsculas.
export function playAnimationTimings(animation, baseUrl = './', AudioCtor = globalThis.Audio, schedule = globalThis.setTimeout) {
  if (!animation || !Array.isArray(animation.timings) || typeof AudioCtor !== 'function') return () => {};
  const timers = [];
  for (const timing of animation.timings) {
    const sound = String(timing?.se?.name || '').trim();
    if (!sound) continue;
    const frame = Math.max(0, Number(timing.frame) || 0);
    const volume = Math.max(0, Math.min(1, (Number(timing.se.volume) || 80) / 100));
    const pitch = Math.max(0.5, Math.min(2, (Number(timing.se.pitch) || 100) / 100));
    const timer = schedule(() => {
      const audio = new AudioCtor();
      const extensions = ['ogg', 'mp3', 'wav'];
      let index = 0;
      const loadNext = () => {
        if (index >= extensions.length) return;
        audio.src = `${baseUrl}audio/se/${encodeURIComponent(sound)}.${extensions[index++]}`;
        audio.volume = volume;
        try { audio.playbackRate = pitch; } catch { /* No compatible en todos los navegadores. */ }
        const result = audio.play?.();
        if (result?.catch) result.catch(() => {});
      };
      audio.onerror = loadNext;
      loadNext();
    }, frame * 50);
    timers.push(timer);
  }
  return () => timers.forEach((timer) => globalThis.clearTimeout(timer));
}
