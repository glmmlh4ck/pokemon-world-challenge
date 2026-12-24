// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addPokemonToCollection, creditPB, loadSave, recordBattleResult, saveProfile, syncAchievementRewards } from '../src/game/account.js';

beforeEach(() => localStorage.clear());

const profile = () => saveProfile({ username: 'Entrenador', avatarId: 'azul' });

describe('recompensas automáticas de logros y rangos', () => {
  it('premia el primer Pokémon y los rangos de colección una sola vez', () => {
    profile();
    for (let i = 0; i < 10; i++) addPokemonToCollection('Pokemon' + i);
    const save = loadSave();
    expect(save.wallet.transactions.filter((tx) => tx.reference.startsWith('achievement:collector:'))).toHaveLength(1);
    expect(save.wallet.transactions.find((tx) => tx.reference === 'achievement:collector:bronze').amount).toBe(10);
    expect(save.wallet.transactions.find((tx) => tx.reference === 'achievement:first-pokemon:complete').amount).toBe(10);
    expect(save.wallet.balance).toBe(20);
    syncAchievementRewards();
    expect(loadSave().wallet.balance).toBe(20);
  });

  it('premia cada rango de victorias y no premia derrotas ni resultados repetidos', () => {
    profile();
    recordBattleResult({ id: 'loss-1', win: false, trainer: 'Lance' });
    recordBattleResult({ id: 'win-1', win: true, trainer: 'Lance' });
    recordBattleResult({ id: 'win-1', win: true, trainer: 'Lance' });
    expect(loadSave().wallet.transactions.filter((tx) => tx.reference.startsWith('achievement:victories:'))).toHaveLength(1);
    expect(loadSave().wallet.balance).toBe(10);
  });

  it('premia primera victoria diaria, siete días distintos y primeros PB', () => {
    profile();
    for (let day = 1; day <= 7; day++) creditPB(35, 'Desafío diario', `daily:2026-12-${String(day).padStart(2, '0')}`);
    const save = loadSave();
    expect(save.wallet.transactions.some((tx) => tx.reference === 'achievement:first-pb:complete')).toBe(true);
    expect(save.wallet.transactions.some((tx) => tx.reference === 'achievement:daily-1:complete')).toBe(true);
    expect(save.wallet.transactions.some((tx) => tx.reference === 'achievement:daily-7:complete')).toBe(true);
  });

  it('el hito de 100 PB cuenta solo recompensas normales, no sus propios premios', () => {
    profile();
    creditPB(100, 'Recompensa de prueba', 'battle:pb100');
    const save = loadSave();
    expect(save.wallet.transactions.find((tx) => tx.reference === 'achievement:pb-100:complete').amount).toBe(20);
    expect(save.wallet.wallet).toBeUndefined();
    expect(save.wallet.balance).toBe(125);
  });

  it('recupera hitos ya alcanzados al abrir el perfil sin duplicar transacciones', () => {
    profile();
    const save = loadSave();
    save.collection.pokemon = Array.from({ length: 10 }, (_, i) => ({ id: 'Pokemon' + i }));
    localStorage.setItem('pwc.save', JSON.stringify(save));
    syncAchievementRewards();
    syncAchievementRewards();
    expect(loadSave().wallet.transactions.filter((tx) => tx.reference.startsWith('achievement:collector:'))).toHaveLength(1);
  });
});
