// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from 'vitest';
import { creditPB, loadSave, recordBattleResult, saveProfile } from '../src/game/account.js';
import { DAILY_CHALLENGE_WIN_PB, STANDARD_BATTLE_WIN_PB } from '../src/game/rewards.js';

beforeEach(() => localStorage.clear());

describe('recompensas de PB por victorias', () => {
  it('define una recompensa estándar de 20 PB y una diaria de 50 PB', () => {
    expect(STANDARD_BATTLE_WIN_PB).toBe(20);
    expect(DAILY_CHALLENGE_WIN_PB).toBe(50);
  });

  it('registra una victoria con identificador y evita duplicar el mismo resultado', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    recordBattleResult({ id: 'battle-unique-1', win: true, trainer: 'Lance', level: 3, turns: 12 });
    recordBattleResult({ id: 'battle-unique-1', win: true, trainer: 'Lance', level: 3, turns: 12 });
    expect(loadSave().history.battles).toHaveLength(1);
  });

  it('permite acreditar PB por victoria sin duplicar la misma operación', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    creditPB(STANDARD_BATTLE_WIN_PB, 'Victoria en combate', 'battle:battle-unique-1');
    creditPB(STANDARD_BATTLE_WIN_PB, 'Victoria en combate', 'battle:battle-unique-1');
    expect(loadSave().wallet.balance).toBe(STANDARD_BATTLE_WIN_PB + 5);
    expect(loadSave().wallet.transactions).toHaveLength(2);
    expect(loadSave().wallet.transactions.some((tx) => tx.reference === 'achievement:first-pb:complete')).toBe(true);
  });

  it('mantiene separada la recompensa diaria de la recompensa estándar', () => {
    expect(DAILY_CHALLENGE_WIN_PB).toBe(35);
    expect(DAILY_CHALLENGE_WIN_PB).toBeGreaterThan(STANDARD_BATTLE_WIN_PB);
  });
});
