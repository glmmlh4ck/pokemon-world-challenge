import { BattleEffects, BattleMoveAnims, BattleOtherAnims } from './showdown-move-anims.ts';

export const SHOWDOWN_ANIMATED_MOVE_IDS = Object.keys(BattleMoveAnims).sort();

const BLOCKED_ASSETS = new Set(['icicle.png', 'lightning.png', 'bone.png', 'rocks.png', 'rock1.png', 'rock2.png']);
const easing = (name) => ({
  linear: 'linear', accel: 'cubic-bezier(.4,0,1,1)', decel: 'cubic-bezier(0,0,.2,1)',
  ballistic: 'cubic-bezier(.2,.8,.2,1)', ballistic2Back: 'cubic-bezier(.3,0,.6,1)',
  ballistic2Under: 'cubic-bezier(.4,0,.8,.4)', ballisticUp: 'cubic-bezier(.2,.7,.3,1)',
  swing: 'cubic-bezier(.3,.7,.4,1)',
}[name] || 'ease');

export function playShowdownMoveAnimation(field, moveName, side = 'me') {
  if (!field || typeof document === 'undefined') return () => {};
  const moveId = String(moveName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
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
    const actor = {
      x: Number.isFinite(x) ? x : (key === 'me' ? 170 : 470),
      y: Number.isFinite(y) ? y : 150,
      z: key === 'me' ? 20 : 10,
      sp: img ? { url: img.currentSrc || img.src, w: 120, h: 120 } : { url: '', w: 100, h: 100 },
      delay(ms) { this._delay = (this._delay || 0) + Math.max(0, Number(ms) || 0); },
      behind(amount = 0) { return this.z + Number(amount || 0); },
      leftof(amount = 0) { return this.x + Number(amount || 0); },
      anim(props = {}, transition = 'linear') {
        const duration = Math.max(1, Number(props.time) || 300);
        const delay = this._delay || 0;
        this._delay = 0;
        if (!img?.animate) return;
        const from = { transform: img.style.transform || 'translate(0,0) scale(1)', opacity: img.style.opacity || '1' };
        const tx = Number(props.x ?? this.x), ty = Number(props.y ?? this.y);
        const dx = (tx - this.x) * scale, dy = (ty - this.y) * scale;
        const sx = Number(props.xscale ?? props.scale ?? 1), sy = Number(props.yscale ?? props.scale ?? 1);
        const frames = [from, { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, opacity: String(props.opacity ?? 1) }];
        const run = () => { if (!disposed) { const a = img.animate(frames, { duration, easing: easing(transition), fill: 'forwards' }); animations.add(a); } };
        if (delay) later(run, delay); else run();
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
      const src = `${import.meta.env.BASE_URL}animations/showdown/fx/${file}`;
      const img = document.createElement('img');
      img.className = 'showdown-effect';
      img.alt = '';
      img.draggable = false;
      img.src = src;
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
  try { entry.anim(scene, [attacker, defender]); }
  catch (error) { console.warn('No se pudo ejecutar la coreografía Showdown:', moveId, error); }
  return () => {
    disposed = true;
    timers.forEach(clearTimeout); timers.clear();
    animations.forEach((animation) => { try { animation.cancel(); } catch {} });
    animations.clear();
    layer.remove();
  };
}
