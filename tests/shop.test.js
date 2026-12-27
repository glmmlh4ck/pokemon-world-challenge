import { describe, expect, it } from 'vitest';
import { getLegendaryWins, getShopCatalog, getShopItemState } from '../src/game/shop.js';

describe('catálogo de la tienda Pokémon', () => {
  it('incluye especies y formas de todas las generaciones con precios válidos', () => {
    const catalog = getShopCatalog();
    expect(catalog.length).toBeGreaterThan(1000);
    expect(new Set(catalog.map((item) => item.id)).size).toBe(catalog.length);
    expect(new Set(catalog.map((item) => item.generation))).toEqual(new Set([1,2,3,4,5,6,7,8,9]));
    expect(catalog.every((item) => Number.isSafeInteger(item.price) && item.price > 0)).toBe(true);
    expect(catalog.some((item) => /-Mega(?:-|$)/i.test(item.id) || /gmax/i.test(item.forme))).toBe(false);
    expect(catalog.filter((item) => item.baseSpecies === 'Pikachu')).toHaveLength(1);
    expect(catalog.find((item) => item.baseSpecies === 'Pikachu')?.id).toBe('Pikachu');
  });

  it('asigna la región por la especie original de la línea evolutiva', () => {
    const catalog = new Map(getShopCatalog().map((item) => [item.id, item]));
    for (const id of ['Steelix','Scizor','Kingdra','Rhyperior','Marowak-Alola','Persian-Alola','Arcanine-Hisui','Tauros-Paldea-Combat']) {
      expect(catalog.get(id)?.regionGeneration, id).toBe(1);
    }
    for (const id of ['Corsola-Galar','Typhlosion-Hisui','Overqwil','Cursola']) {
      expect(catalog.get(id)?.regionGeneration, id).toBe(2);
    }
    expect(catalog.get('Pikachu')?.regionGeneration).toBe(1);
    expect(catalog.get('Hitmonchan')?.regionGeneration).toBe(1);
    expect(catalog.get('Lucario')?.regionGeneration).not.toBe(1);
    expect(catalog.get('Garchomp')?.regionGeneration).not.toBe(1);
    expect(catalog.get('Sylveon')?.regionGeneration).toBe(1);
    expect(catalog.get('Espeon')?.regionGeneration).toBe(1);
    expect(catalog.get('Umbreon')?.regionGeneration).toBe(1);
    expect(catalog.get('Mr. Mime-Galar')?.regionGeneration).not.toBe(2);
  });

  it('mantiene Mewtwo normal como única entrada y lo asocia a Kanto', () => {
    const catalog = getShopCatalog();
    const mewtwo = catalog.filter((item) => item.name.startsWith('Mewtwo'));
    expect(mewtwo.map((item) => item.id)).toEqual(['Mewtwo']);
    expect(mewtwo.every((item) => item.legendary && item.regionId === 'kanto')).toBe(true);
  });

  it('bloquea la compra legendaria hasta cinco victorias completas de su región', () => {
    const item = getShopCatalog().find((entry) => entry.id === 'Mewtwo');
    const save = { wallet: { balance: 5000 }, collection: { pokemon: [] }, progression: { regions: { kanto: { fullTournamentWins: 4 } } } };
    expect(getLegendaryWins(save, 'kanto')).toBe(4);
    expect(getShopItemState(item, save)).toMatchObject({ locked: true, wins: 4, canPurchase: false });
    save.progression.regions.kanto.fullTournamentWins = 5;
    expect(getShopItemState(item, save)).toMatchObject({ locked: false, wins: 5, canPurchase: true });
  });

  it('muestra los artículos ya poseídos como no comprables', () => {
    const item = getShopCatalog().find((entry) => entry.id === 'Pikachu');
    const save = { wallet: { balance: 5000 }, collection: { pokemon: [{ id: 'Pikachu' }] }, progression: { regions: {} } };
    expect(getShopItemState(item, save)).toMatchObject({ owned: true, canPurchase: false });
  });
});

it('mantiene precios escalonados para Pokémon y bloquea legendarios hasta cinco ligas', async () => {
  const { priceForPokemon } = await import('../src/game/shop.js');
  expect(priceForPokemon({ baseStats: { hp: 50, atk: 40, def: 40, spa: 30, spd: 30, spe: 60 }, name: 'Rattata' })).toBe(100);
  expect(priceForPokemon({ baseStats: { hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 100 }, name: 'Mewtwo', baseSpecies: 'Mewtwo' })).toBe(1000);
});
