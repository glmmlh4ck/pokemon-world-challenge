import { describe, expect, it } from 'vitest';
import { BattleEffects, BattleMoveAnims, BattleOtherAnims } from '../src/engine/showdown-move-anims.ts';
import { playShowdownMoveAnimation, resolveShowdownAnimationId } from '../src/engine/showdown-renderer.js';

describe('coreografías de Pokémon Showdown', () => {
  it('incluye animaciones específicas de movimientos habituales', () => {
    for (const move of ['flamethrower', 'surf', 'hydropump', 'thunderbolt', 'earthquake', 'icebeam', 'shadowball', 'protect', 'spikes']) {
      expect(BattleMoveAnims[move]?.anim, move).toBeTypeOf('function');
    }
  });

  it('incluye recursos y animaciones auxiliares necesarios para las coreografías', () => {
    expect(BattleEffects.fireball.url).toBe('fireball.png');
    expect(BattleEffects.waterwisp.url).toBe('waterwisp.png');
    expect(BattleOtherAnims.hydroshot.anim).toBeTypeOf('function');
    expect(BattleOtherAnims.selfstatus.anim).toBeTypeOf('function');
  });

  it('no falla si el movimiento no tiene coreografía Showdown', () => {
    expect(() => playShowdownMoveAnimation(null, 'move-does-not-exist')).not.toThrow();
    expect(typeof playShowdownMoveAnimation(null, 'move-does-not-exist')).toBe('function');
  });
});

it('Rayo reutiliza la coreografía de Trueno y conserva las animaciones de embestida', () => {
  expect(resolveShowdownAnimationId('Thunderbolt')).toBe('thunder');
  expect(resolveShowdownAnimationId('U-turn')).toBe('uturn');
  expect(resolveShowdownAnimationId('Quick Attack')).toBe('quickattack');
});
