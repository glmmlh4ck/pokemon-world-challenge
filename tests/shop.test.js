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

  it('marca como legendarias todas las formas de Mewtwo y asocia Kanto', () => {
    const catalog = getShopCatalog();
    const mewtwo = catalog.filter((item) => item.name.startsWith('Mewtwo'));
    expect(mewtwo.length).toBeGreaterThan(1);
    expect(mewtwo.every((item) => item.legendary && item.regionId === 'kanto'), JSON.stringify(mewtwo.map((item) => ({ name: item.name, legendary: item.legendary, generation: item.generation, regionGeneration: item.regionGeneration, regionId: item.regionId })))).toBe(true);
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
