import { describe, expect, it } from 'vitest';
import { getTrainerSkinCatalog, getTrainerSkinState } from '../src/game/trainer-skins.js';

describe('catálogo de skins de entrenador', () => {
  it('ofrece skins cosméticas de varias regiones con sprites y precios válidos', () => {
    const skins = getTrainerSkinCatalog();
    expect(skins).toHaveLength(30);
    expect(new Set(skins.map((skin) => skin.id)).size).toBe(skins.length);
    expect(new Set(skins.map((skin) => skin.sprite)).size).toBe(skins.length);
    expect(skins.every((skin) => skin.sprite && skin.nombre && Number.isSafeInteger(skin.price) && skin.price >= 250)).toBe(true);
    expect(new Set(skins.map((skin) => skin.region))).toEqual(new Set(['Kanto','Johto','Hoenn','Sinnoh','Teselia','Kalos','Alola','Galar','Paldea']));
  });

  it('solo permite comprar una vez y refleja el saldo disponible', () => {
    const red = getTrainerSkinCatalog().find((skin) => skin.id === 'skin-red');
    const save = { wallet: { balance: 500 }, collection: { avatars: [] } };
    expect(getTrainerSkinState(red, save)).toMatchObject({ owned: false, affordable: false, canPurchase: false, missingPB: 100 });
    save.wallet.balance = 600;
    expect(getTrainerSkinState(red, save)).toMatchObject({ owned: false, affordable: true, canPurchase: true, missingPB: 0 });
    save.collection.avatars.push({ id: 'skin-red' });
    expect(getTrainerSkinState(red, save)).toMatchObject({ owned: true, canPurchase: false });
  });
});
