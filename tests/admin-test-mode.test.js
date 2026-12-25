// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  enterAdminTestMode, exitAdminTestMode, initializeAdminTestMode,
  isAdminTestMode, prepareAdminRegionalTest, resetAdminTestSave, setAdminTestPB,
} from '../src/game/admin-test-mode.js';
import { getRegionalLeague } from '../src/game/regional-tournaments.js';

const makeSave = () => ({
  schemaVersion: 1,
  profile: { username: 'Tester', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' },
  wallet: { balance: 123, transactions: [{ id: 'real-credit', type: 'credit', amount: 123, reason: 'real', reference: 'real-credit' }] },
  collection: { pokemon: [], items: [], avatars: [], music: [] },
  progression: { regions: {}, difficulties: { easy: false, normal: false, hard: false } },
  history: { battles: [] },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('modo de pruebas administrativo', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pwc.save', JSON.stringify(makeSave()));
  });

  it('mantiene aislada la partida real al entrar y salir del modo de pruebas', () => {
    const real = localStorage.getItem('pwc.save');
    enterAdminTestMode();
    expect(isAdminTestMode()).toBe(true);
    setAdminTestPB(9000);
    prepareAdminRegionalTest('paldea', 8, 4);
    expect(JSON.parse(localStorage.getItem('pwc.save')).wallet.balance).toBe(9000);
    expect(localStorage.getItem('pwc.adminTest.save')).toBe(localStorage.getItem('pwc.save'));
    exitAdminTestMode();
    expect(isAdminTestMode()).toBe(false);
    expect(localStorage.getItem('pwc.save')).toBe(real);
  });

  it('restaura el progreso de pruebas tras recargar la aplicación', () => {
    enterAdminTestMode();
    prepareAdminRegionalTest('hoenn', 5, 2);
    const testSave = localStorage.getItem('pwc.save');
    localStorage.setItem('pwc.save', 'corrupted-by-reload');
    expect(initializeAdminTestMode()).toBe(true);
    expect(localStorage.getItem('pwc.save')).toBe(testSave);
  });

  it('prepara las nueve regiones y permite saltar a cualquiera de sus trece combates', () => {
    enterAdminTestMode();
    const regions = ['kanto','johto','hoenn','sinnoh','teselia','kalos','alola','galar','paldea'];
    for (const regionId of regions) {
      const prepared = prepareAdminRegionalTest(regionId, 12, 3);
      const save = JSON.parse(localStorage.getItem('pwc.save'));
      const progress = save.progression.regions[regionId];
      expect(prepared.stageIndex).toBe(12);
      expect(getRegionalLeague(regionId)).toHaveLength(13);
      expect(progress.currentStage).toBe(12);
      expect(progress.completedStages).toHaveLength(12);
      expect(progress.selectedTeam).toHaveLength(6);
      expect(progress.giftedTeam).toHaveLength(6);
      expect(progress.difficulty).toBe(3);
    }
  });

  it('permite ajustar los PB de prueba y reiniciar solo esa partida', () => {
    enterAdminTestMode();
    setAdminTestPB(7654);
    expect(JSON.parse(localStorage.getItem('pwc.save')).wallet.balance).toBe(7654);
    resetAdminTestSave();
    expect(JSON.parse(localStorage.getItem('pwc.save')).wallet.balance).toBe(123);
    expect(isAdminTestMode()).toBe(true);
    expect(JSON.parse(localStorage.getItem('pwc.adminTest.backup')).wallet.balance).toBe(123);
  });
});
