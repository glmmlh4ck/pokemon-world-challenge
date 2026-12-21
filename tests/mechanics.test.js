import { describe, it, expect } from 'vitest';
import { applyFx } from '../src/game/playback.js';
import { translate } from '../src/engine/log.js';

const makeState = () => ({
  turn: 4,
  me: { species: 'Gengar', hp: 100, max: 100, item: 'Lum Berry', volatiles: {}, boosts: {} },
  foe: { species: 'Snorlax', hp: 200, max: 200, item: 'Leftovers', volatiles: {}, boosts: {} },
  fb: {},
});
const look = () => ({});

describe('regresión de mecánicas y reproducción visual', () => {
  it('la confusión no desaparece en el mismo turno en que se aplica', () => {
    const d = makeState();
    applyFx(d, ['-start', 'p1a: Gengar', 'move: Confusion'], look);
    applyFx(d, ['-end', 'p1a: Gengar', 'Confusion'], look);
    expect(d.me.volatiles.confusion).toBeDefined();
    applyFx(d, ['turn', '', '5'], look);
    applyFx(d, ['-end', 'p1a: Gengar', 'Confusion'], look);
    expect(d.me.volatiles.confusion).toBeUndefined();
  });

  it('una baya puede curar la confusión inmediatamente', () => {
    const d = makeState();
    applyFx(d, ['-start', 'p1a: Gengar', 'move: Confusion'], look);
    applyFx(d, ['-end', 'p1a: Gengar', 'Confusion', '[from] item: Lum Berry'], look);
    expect(d.me.volatiles.confusion).toBeUndefined();
  });

  it('Desarme actualiza el objeto y conserva cuál se ha perdido', () => {
    const d = makeState();
    applyFx(d, ['-enditem', 'p2a: Snorlax', 'Leftovers', '[from] move: Knock Off'], look);
    expect(d.foe.item).toBe('');
    expect(d.foe.removedItem).toBe('Leftovers');
  });

  it('el historial identifica el objeto quitado con Desarme', () => {
    const [entry] = translate(['|-enditem|p2a: Snorlax|Leftovers|[from] move: Knock Off'], 'Cintia');
    expect(entry.txt).toMatch(/perdió/i);
    expect(entry.txt).toMatch(/Leftovers/i);
    expect(entry.txt).toMatch(/Desarme|Knock Off/i);
  });
});
