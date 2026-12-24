// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { creditPB, equipHeldItem, loadSave, purchaseHeldItem } from '../src/game/account.js';
import { getHeldItemById, getHeldItemCatalog } from '../src/game/items.js';

const freshSave = () => ({
  schemaVersion: 1,
  profile: { username: 'Tester', avatarId: 'azul', createdAt: '2026-01-01T00:00:00.000Z' },
  wallet: { balance: 0, transactions: [] },
  collection: {
    pokemon: [{ id: 'Pikachu', source: 'test' }, { id: 'Bulbasaur', source: 'test' }],
    avatars: [], music: [],
  },
  progression: { regions: {} },
  history: { battles: [] },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('pwc.save', JSON.stringify(freshSave()));
});

describe('tienda e inventario de objetos', () => {
  it('incluye objetos competitivos, bayas y megapiedras del simulador', () => {
    const ids = new Set(getHeldItemCatalog().map((item) => item.id));
    expect(ids.has('lifeorb')).toBe(true);
    expect(ids.has('assaultvest')).toBe(true);
    expect(ids.has('sitrusberry')).toBe(true);
    expect(ids.has('charizarditex')).toBe(true);
  });

  it('una compra desbloquea el objeto para equiparlo a varios Pokémon', () => {
    creditPB(3000, 'Saldo de prueba', 'test:held-items');
    const lifeOrb = getHeldItemById('lifeorb');
    expect(lifeOrb).toBeTruthy();
    purchaseHeldItem(lifeOrb.id, lifeOrb.price, 'shop:item:lifeorb');
    equipHeldItem('Pikachu', lifeOrb.id);
    equipHeldItem('Bulbasaur', lifeOrb.id);
    const save = loadSave();
    expect(save.collection.items.map((item) => item.id)).toEqual(['lifeorb']);
    expect(save.collection.pokemon.map((pokemon) => pokemon.heldItem)).toEqual(['lifeorb', 'lifeorb']);
    expect(() => purchaseHeldItem(lifeOrb.id, lifeOrb.price, 'shop:item:lifeorb:again')).toThrow(/ya está desbloqueado/i);
  });

  it('permite retirar un objeto sin consumir el desbloqueo', () => {
    creditPB(3000, 'Saldo de prueba', 'test:held-items-2');
    const item = getHeldItemById('leftovers');
    purchaseHeldItem(item.id, item.price, 'shop:item:leftovers');
    equipHeldItem('Pikachu', item.id);
    equipHeldItem('Pikachu', '');
    expect(loadSave().collection.pokemon[0].heldItem).toBeUndefined();
    expect(loadSave().collection.items.some((entry) => entry.id === item.id)).toBe(true);
  });
});

it('mantiene precios equilibrados por categoría de objeto', () => {
  expect(getHeldItemById('sitrusberry').price).toBe(80);
  expect(getHeldItemById('lifeorb').price).toBe(250);
  expect(getHeldItemById('charizarditex').price).toBe(600);
  expect(getHeldItemCatalog().filter((item) => item.category === 'other').every((item) => item.price === 150)).toBe(true);
});
