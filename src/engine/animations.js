// Reproductor de animaciones RPG Maker XP exportadas a JSON.
export const ANIMATION_FRAME_MS = 80;
const SHEET_COLUMNS = 5;
const SHEET_ROWS = 2;

export function normalizeAnimationCatalog(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((entry) =>
    entry && Number.isInteger(entry.id) &&
    typeof entry.name === 'string' && entry.name.trim() &&
    typeof entry.animation_name === 'string' && entry.animation_name.trim() &&
    Number(entry.frame_max) > 0 && Array.isArray(entry.frames) &&
    entry.frames.length > 0 &&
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
  Psychic: 14, Ground: 27, Poison: 29, Ice: 36, Grass: 38,
  Fighting: 6, Rock: 27, Fairy: 26, Flying: 18,
};
const normalize = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const MOVE_ANIMATION = {
  flamethrower: 35, fireblast: 35, blastburn: 35, overheat: 35, eruption: 35,
  surf: 33, hydropump: 33, waterfall: 33, scald: 33, muddywater: 33,
  thunder: 10, thunderbolt: 24, wildcharge: 24, voltswitch: 24, discharge: 24,
  earthquake: 27, bulldoze: 27, stompingtantrum: 27, highhorsepower: 27,
  icebeam: 36, blizzard: 36, freezedry: 36, iciclecrash: 36,
  shadowball: 11, darkpulse: 11, nightdaze: 11,
  psychic: 14, psyshock: 14, futuresight: 14, storedpower: 14,
  toxic: 29, sludgebomb: 29, sludgewave: 29, venoshock: 29,
  leafstorm: 38, energyball: 38, gigadrain: 38, leafblade: 38,
  explosion: 8, selfdestruct: 8, mindblown: 8,
  swordsdance: 14, calmmind: 14, recover: 15, roost: 15,
  transform: 17, cut: 19, smokescreen: 23, protect: 32,
  megavolution: 34, closecombat: 6, brickbreak: 6, machpunch: 6,
  moonblast: 26, dazzlinggleam: 26, playrough: 26,
};

export function animationForMove(catalog, moveName, type = 'Normal') {
  if (!Array.isArray(catalog) || !catalog.length) return null;
  const preferred = MOVE_ANIMATION[normalize(moveName)] || TYPE_ANIMATION[type] || 31;
  return catalog.find((entry) => entry.id === preferred) || catalog.find((entry) => entry.id === 31) || null;
}

// La tabla RPG Maker está serializada por columnas: primero todos los patrones,
// después las X, las Y, el zoom, el ángulo, el espejo, la opacidad y la mezcla.
export function readAnimationCell(frame, index) {
  const count = Math.max(0, Number(frame?.cell_max) || 0);
  const data = frame?.cell_data?.data;
  if (!Array.isArray(data) || index < 0 || index >= count || data.length < count * 8) return null;
  const field = (n) => Number(data[n * count + index]) || 0;
  const pattern = field(0);
  if (!Number.isInteger(pattern) || pattern < 0 || pattern >= SHEET_COLUMNS * SHEET_ROWS) return null;
  return {
    pattern, x: field(1), y: field(2), zoom: field(3) || 100,
    angle: field(4), mirror: !!field(5), opacity: Math.max(0, Math.min(255, field(6) || 0)),
    blend: Math.max(0, Math.min(2, field(7))),
  };
}

export function playSpriteAnimation(canvas, animation, sheetsBase = './animations/sprites/', side = 'me', ImageCtor = globalThis.Image) {
  if (!canvas || !animation || !Array.isArray(animation.frames) || !animation.frames.length || typeof ImageCtor !== 'function') return () => {};
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return () => {};
  let stopped = false, raf = 0, image = null;
  const dpr = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, rect.width || canvas.parentElement?.clientWidth || 320);
  const height = Math.max(1, rect.height || canvas.parentElement?.clientHeight || 220);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const scale = Math.min(1.05, Math.max(0.58, height / 260));
  const centerX = side === 'me' ? width * 0.75 : width * 0.25;
  const position = Number(animation.position);
  const centerY = height * (position === 0 ? 0.27 : position === 2 ? 0.73 : 0.5);
  const frameMs = ANIMATION_FRAME_MS;
  const request = globalThis.requestAnimationFrame || ((fn) => globalThis.setTimeout(() => fn(globalThis.performance?.now?.() || Date.now()), 16));
  const cancel = globalThis.cancelAnimationFrame || globalThis.clearTimeout;
  const clear = () => ctx.clearRect(0, 0, width, height);

  const draw = (frame) => {
    clear();
    const cellWidth = image.naturalWidth / SHEET_COLUMNS;
    const cellHeight = image.naturalHeight / SHEET_ROWS;
    const count = Math.min(16, Math.max(0, Number(frame?.cell_max) || 0));
    for (let i = 0; i < count; i++) {
      const cell = readAnimationCell(frame, i);
      if (!cell) continue;
      const sx = (cell.pattern % SHEET_COLUMNS) * cellWidth;
      const sy = Math.floor(cell.pattern / SHEET_COLUMNS) * cellHeight;
      ctx.save();
      ctx.globalAlpha = cell.opacity / 255;
      ctx.globalCompositeOperation = cell.blend === 1 ? 'lighter' : cell.blend === 2 ? 'difference' : 'source-over';
      ctx.translate(centerX + cell.x * scale, centerY + cell.y * scale);
      ctx.rotate(cell.angle * Math.PI / 180);
      ctx.scale((cell.mirror ? -1 : 1) * cell.zoom / 100 * scale, cell.zoom / 100 * scale);
      ctx.drawImage(image, sx, sy, cellWidth, cellHeight, -cellWidth / 2, -cellHeight / 2, cellWidth, cellHeight);
      ctx.restore();
    }
  };

  const start = (now) => {
    if (stopped) return;
    const frameIndex = Math.floor((now - start.time) / frameMs);
    if (frameIndex >= animation.frames.length) { clear(); return; }
    draw(animation.frames[frameIndex]);
    raf = request((next) => start(next));
  };
  start.time = 0;
  image = new ImageCtor();
  image.onload = () => {
    if (stopped) return;
    canvas.parentElement?.classList.remove('animation-fallback');
    start.time = (globalThis.performance?.now?.() || Date.now());
    draw(animation.frames[0]);
    raf = request((now) => start(now));
  };
  image.onerror = () => { canvas.parentElement?.classList.add('animation-fallback'); clear(); };
  image.src = `${sheetsBase}${encodeURIComponent(animation.animation_name)}.png`;
  return () => { stopped = true; if (raf) cancel(raf); clear(); };
}

export function playAnimationTimings(animation, baseUrl = './', AudioCtor = globalThis.Audio, schedule = globalThis.setTimeout, masterVolume = 100) {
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
          const master = typeof masterVolume === 'function' ? masterVolume() : masterVolume;
        audio.volume = volume * Math.max(0, Math.min(1, (Number(master) || 0) / 100));
        try { audio.playbackRate = pitch; } catch { /* No compatible en todos los navegadores. */ }
        const result = audio.play?.();
        if (result?.catch) result.catch(() => {});
      };
      audio.onerror = loadNext;
      loadNext();
    }, frame * ANIMATION_FRAME_MS);
    timers.push(timer);
  }
  return () => timers.forEach((timer) => globalThis.clearTimeout(timer));
}
