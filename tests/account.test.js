// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addPokemonToCollection, creditPB, exportSave, getSaveSummary, importSave, loadSave, purchasePokemon, readBackup, saveProfile, spendPB, validateSave } from '../src/game/account.js';

beforeEach(() => localStorage.clear());

describe('partida local y perfil', () => {
  it('crea y conserva el perfil tras recargar el módulo', async () => {
    saveProfile({ username: 'Adri', avatarId: 'cintia' });
    expect(loadSave().profile.username).toBe('Adri');
    expect(loadSave().profile.avatarId).toBe('cintia');
  });
  it('no sobrescribe una partida local dañada al intentar crear un perfil', () => {
    localStorage.setItem('pwc.save', '{corrupto');
    expect(() => saveProfile({ username: 'Jugador', avatarId: 'azul' })).toThrow(/no se sobrescribirá/i);
    expect(localStorage.getItem('pwc.save')).toBe('{corrupto');
  });
  it('valida nombre y avatar', () => {
    expect(() => saveProfile({ username: 'A', avatarId: 'cintia' })).toThrow(/2 y 20/);
    expect(() => saveProfile({ username: 'Jugador', avatarId: '' })).toThrow(/avatar/i);
  });
  it('exporta e importa la partida completa y conserva una copia anterior', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    creditPB(40, 'Prueba', 'reward:test');
    const exported = exportSave();
    saveProfile({ username: 'Otro', avatarId: 'lance' });
    importSave(exported);
    expect(loadSave().profile.username).toBe('Entrenador');
    expect(readBackup().profile.username).toBe('Otro');
    expect(getSaveSummary()).toMatchObject({ username: 'Entrenador', balance: 40 });
  });
  it('rechaza JSON corrupto, versiones desconocidas e integridad incorrecta sin tocar la partida', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    expect(() => importSave('{')).toThrow(/JSON/);
    expect(() => importSave(JSON.stringify({ schemaVersion: 999 }))).toThrow(/versión/i);
    const invalid = loadSave(); invalid.wallet.balance = 999;
    expect(() => importSave(JSON.stringify(invalid))).toThrow(/saldo/i);
    expect(loadSave().profile.username).toBe('Entrenador');
  });
});

describe('monedero y colección', () => {
  it('registra recompensas de forma idempotente y nunca permite saldo negativo', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    creditPB(10, 'Victoria', 'battle:1');
    creditPB(10, 'Victoria', 'battle:1');
    expect(loadSave().wallet.balance).toBe(10);
    expect(() => spendPB(11, 'Compra', 'shop:1')).toThrow(/suficientes/);
    spendPB(4, 'Compra', 'shop:1');
    expect(loadSave().wallet.balance).toBe(6);
    expect(() => spendPB(4, 'Compra repetida', 'shop:1')).toThrow(/procesado/);
  });
  it('no duplica Pokémon y compra con débito atómico', () => {
    saveProfile({ username: 'Entrenador', avatarId: 'azul' });
    creditPB(100, 'Prueba', 'reward:1');
    expect(addPokemonToCollection('pikachu').added).toBe(true);
    expect(addPokemonToCollection('pikachu').added).toBe(false);
    expect(() => purchasePokemon('pikachu', 10)).toThrow(/ya forma parte/);
    purchasePokemon('bulbasaur', 35);
    expect(loadSave().wallet.balance).toBe(65);
    expect(loadSave().collection.pokemon.map((p) => p.id)).toEqual(['pikachu', 'bulbasaur']);
    expect(() => validateSave({ ...loadSave(), collection: { ...loadSave().collection, pokemon: [{ id: 'pikachu' }, { id: 'pikachu' }] } })).toThrow(/duplicados/);
  });
});
