import { BattleEffects, BattleMoveAnims, BattleOtherAnims } from './showdown-move-anims.ts';

export const SHOWDOWN_ANIMATED_MOVE_IDS = Object.keys(BattleMoveAnims).sort();
export const resolveShowdownAnimationId = (moveName) => {
  const id = String(moveName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return id === 'thunderbolt' ? 'thunder' : id;
};

const BLOCKED_ASSETS = new Set(['icicle.png', 'bone.png', 'rocks.png', 'rock1.png', 'rock2.png']);
const easing = (name) => ({
  linear: 'linear', accel: 'cubic-bezier(.4,0,1,1)', decel: 'cubic-bezier(0,0,.2,1)',
  ballistic: 'cubic-bezier(.2,.8,.2,1)', ballistic2Back: 'cubic-bezier(.3,0,.6,1)',
  ballistic2Under: 'cubic-bezier(.4,0,.8,.4)', ballisticUp: 'cubic-bezier(.2,.7,.3,1)',
  swing: 'cubic-bezier(.3,.7,.4,1)',
}[name] || 'ease');

export function playShowdownMoveAnimation(field, moveName, side = 'me', hitCount = 1) {
  if (!field || typeof document === 'undefined') return () => {};
  const moveId = resolveShowdownAnimationId(moveName);
  const entry = BattleMoveAnims[moveId];
  if (!entry?.anim) return () => {};
  const host = field.closest('.field') || field.parentElement;
  const layer = document.createElement('div');
  layer.className = 'showdown-fx-layer';
  field.append(layer);
  const timers = new Set(), animations = new Set();
  const rect = host.getBoundingClientRect();
  const width = Math.max(1, rect.width || 640), height = Math.max(1, rect.height || 300);
  const scale = width / 640;
  const sprites = {
    me: host.querySelector('.spr.m img'),
    foe: host.querySelector('.spr.f img'),
  };
  const makeActor = (key) => {
    const img = sprites[key];
    const r = img?.getBoundingClientRect?.() || { left: 0, top: 0, width: 96, height: 96 };
    const x = ((r.left + r.width / 2) - rect.left) / scale;
    const y = ((r.top + r.height / 2) - rect.top) / scale;
    const originX = Number.isFinite(x) ? x : (key === 'me' ? 170 : 470);
    const originY = Number.isFinite(y) ? y : 150;
    const actor = {
      x: originX, y: originY, z: key === 'me' ? 20 : 10,
      sp: img ? { url: img.currentSrc || img.src, w: 120, h: 120 } : { url: '', w: 100, h: 100 },
      _sx: 1, _sy: 1, _opacity: 1,
      delay(ms) { this._delay = (this._delay || 0) + Math.max(0, Number(ms) || 0); },
      behind(amount = 0) { return this.z + Number(amount || 0); },
      leftof(amount = 0) { return this.x + Number(amount || 0); },
      anim(props = {}, transition = 'linear') {
        const duration = Math.max(1, Number(props.time) || 300);
        const delay = (this._delay || 0) + timeOffset;
        this._delay = 0;
        const tx = Number(props.x ?? this.x), ty = Number(props.y ?? this.y);
        const sx = Number(props.xscale ?? props.scale ?? this._sx), sy = Number(props.yscale ?? props.scale ?? this._sy);
        const opacity = Number(props.opacity ?? this._opacity);
        const transform = (px, py, xs, ys) => `translate(${(px - originX) * scale}px,${(py - originY) * scale}px) scale(${xs},${ys})`;
        const frames = [
          { transform: transform(this.x, this.y, this._sx, this._sy), opacity: String(this._opacity) },
          { transform: transform(tx, ty, sx, sy), opacity: String(opacity) },
        ];
        const run = () => { if (!disposed && img?.animate) { const a = img.animate(frames, { duration, easing: easing(transition), fill: 'forwards' }); animations.add(a); } };
        if (delay) later(run, delay); else run();
        this.x = tx; this.y = ty; this._sx = sx; this._sy = sy; this._opacity = opacity;
      },
    };
    return actor;
  };
  const attacker = makeActor(side);
  const defender = makeActor(side === 'me' ? 'foe' : 'me');
  let disposed = false, timeOffset = 0;
  const later = (fn, delay) => { const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, Math.max(0, delay)); timers.add(id); return id; };
  const pos = (p = {}) => ({
    x: Number(p.x ?? attacker.x) * scale,
    y: Number(p.y ?? attacker.y) * scale,
    z: Number(p.z ?? 0),
    scale: Number(p.scale ?? 1),
    xscale: Number(p.xscale ?? p.scale ?? 1),
    yscale: Number(p.yscale ?? p.scale ?? 1),
    opacity: Number(p.opacity ?? 1),
  });
  const scene = {
    timeOffset,
    battle: { mySide: { x: 65, y: 65, z: 0 } },
    $bg: { animate() { return this; } },
    wait(ms) { timeOffset += Math.max(0, Number(ms) || 0); },
    backgroundEffect(color, duration = 500, opacity = 0.3, delay = 0) {
      if (typeof color !== 'string' || color.startsWith('url(') && !color.includes('/fx/')) return;
      later(() => {
        const el = document.createElement('div');
        el.className = 'showdown-bg-flash';
        el.style.background = color;
        el.style.opacity = String(Math.max(0, Math.min(1, Number(opacity) || 0)));
        layer.append(el);
        later(() => el.remove(), duration);
      }, delay + timeOffset);
    },
    showEffect(effect, start = {}, end = {}, transition = 'linear', after = '') {
      let data = typeof effect === 'string' ? BattleEffects[effect] : effect;
      if (!data || data.rawHTML) return;
      const file = String(data.url || '');
      if (!file || BLOCKED_ASSETS.has(file.split('/').pop())) return;
      const isLightning = file.split('/').pop() === 'lightning.png';
      const img = document.createElement(isLightning ? 'i' : 'img');
      img.className = `showdown-effect${isLightning ? ' showdown-lightning' : ''}`;
      if (!isLightning) {
        img.alt = '';
        img.draggable = false;
        img.src = `${import.meta.env.BASE_URL}animations/showdown/fx/${file}`;
      }
      const a = pos(start), b = pos({ ...start, ...end });
      const w = Number(data.w) || 100, h = Number(data.h) || 100;
      img.style.width = `${w * scale}px`; img.style.height = `${h * scale}px`;
      const from = { left: `${a.x - w * scale / 2}px`, top: `${a.y - h * scale / 2}px`, opacity: String(a.opacity), transform: `scale(${a.xscale},${a.yscale})` };
      const to = { left: `${b.x - w * scale / 2}px`, top: `${b.y - h * scale / 2}px`, opacity: String(b.opacity), transform: `scale(${b.xscale},${b.yscale})` };
      const startAt = Math.max(0, Number(start.time) || 0) + timeOffset;
      const endAt = Math.max(startAt + 1, (Number(end.time) || 500) + timeOffset);
      later(() => {
        if (disposed) return;
        layer.append(img);
        const duration = endAt - startAt;
        if (img.animate) {
          const frames = [from, to];
          if (after === 'explode') frames.push({ ...to, opacity: 0, transform: 'scale(2)' });
          if (after === 'fade') frames.push({ ...to, opacity: 0 });
          const anim = img.animate(frames, { duration, easing: easing(transition), fill: 'forwards' });
          animations.add(anim);
          later(() => img.remove(), duration + 40);
        } else {
          Object.assign(img.style, from);
          later(() => { Object.assign(img.style, to); later(() => img.remove(), 40); }, duration);
        }
      }, startAt);
    },
    animateEffect(effect, start, end, transition, after) { return this.showEffect(effect, start, end, transition, after); },
  };
  try {
    if (moveId === 'uturn' || moveId === 'quickattack') {
      const homeX = attacker.x, homeY = attacker.y;
      const direction = homeX < defender.x ? -1 : 1;
      const duration = moveId === 'uturn' ? 250 : 170;
      scene.showEffect('wisp', {
        x: homeX, y: homeY, z: attacker.z, scale: 0.35, opacity: 0.75, time: 0,
      }, {
        x: defender.x, y: defender.y, z: defender.z, scale: 1.8, opacity: 0, time: duration + 180,
      }, 'accel', 'fade');
      scene.showEffect('impact', {
        x: defender.x, y: defender.y, z: defender.z, scale: 0.2, opacity: 0.8, time: duration,
      }, {
        scale: 1.25, opacity: 0, time: duration + 220,
      }, 'linear');
      attacker.anim({ x: defender.x + direction * 52, y: defender.y + 28, time: duration, opacity: 1 }, 'accel');
      attacker.delay(duration);
      attacker.anim({ x: homeX, y: homeY, time: moveId === 'uturn' ? 290 : 210, opacity: 1 }, 'decel');
      defender.delay(duration - 20);
      defender.anim({ z: defender.behind(24), time: 100 }, 'swing');
      defender.anim({ time: 180 }, 'swing');
    } else {
      const repeats = Math.max(1, Math.min(10, Number(hitCount) || 1));
      for (let hit = 0; hit < repeats; hit++) {
        if (hit) scene.wait(650);
        entry.anim(scene, [attacker, defender]);
      }
    }
  } catch (error) { console.warn('No se pudo ejecutar la coreografía Showdown:', moveId, error); }
  return () => {
    disposed = true;
    timers.forEach(clearTimeout); timers.clear();
    animations.forEach((animation) => { try { animation.cancel(); } catch {} });
    animations.clear();
    layer.remove();
  };
}
