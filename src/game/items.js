import { Dex } from '@pkmn/sim';

const dex = Dex.forGen(9);
const toID = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const COMPETITIVE = new Set([
  'assaultvest','choicescarf','choiceband','choicespecs','lifeorb','leftovers','focussash',
  'rockyhelmet','expertbelt','eviolite','heavydutyboots','muscleband','wiseglasses',
  'weaknesspolicy','airballoon','mentalherb','whiteherb','redcard','ejectbutton',
  'covertcloak','loadeddice','clearamulet','boosterenergy','blacksludge','flameorb',
  'toxicorb','lightclay','terrainextender','heatrock','damprock','smoothrock','icyrock',
  'bindingband','metronome','widelens','zoomlens','scopelens','razorclaw',
  'safetygoggles','shedshell','throatspray','blunderpolicy','ejectpack'
].map(toID));

function categoryOf(item) {
  if (item.megaStone || item.megaEvolves) return 'mega';
  if (item.isBerry) return 'berries';
  if (COMPETITIVE.has(toID(item.id)) || item.fling || item.onModifyDamage || item.onModifyAtk
    || item.onModifySpA || item.onModifySpe || item.onModifyDef || item.onModifySpD) return 'competitive';
  return 'other';
}

function priceOf(category) {
  if (category === 'mega') return 1200;
  if (category === 'berries') return 180;
  if (category === 'competitive') return 550;
  return 350;
}

// El catálogo se obtiene del mismo Pokédex de objetos que utiliza el simulador.
export const HELD_ITEM_CATALOG = dex.items.all()
  .filter((item) => item.exists && item.gen > 0 && !item.isPokeball
    && !['Future', 'Unobtainable'].includes(item.isNonstandard)
    && (item.fling || item.isBerry || item.megaStone || item.megaEvolves || item.zMove
      || item.itemUser || item.onPlate || item.onDrive || item.onMemory || item.onPrimal
      || item.onModifyDamage || item.onModifyAtk || item.onModifySpA || item.onModifySpe
      || item.onModifyDef || item.onModifySpD))
  .map((item) => {
    const category = categoryOf(item);
    return {
      id: item.id, name: item.name, category, price: priceOf(category),
      description: item.shortDesc || item.desc || 'Objeto equipable con efecto propio.',
      megaSpecies: item.megaEvolves || '', isMegaStone: category === 'mega', isBerry: category === 'berries',
    };
  })
  .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name, 'en'));

export const getHeldItemCatalog = () => HELD_ITEM_CATALOG;
export const getHeldItemById = (id) => HELD_ITEM_CATALOG.find((item) => toID(item.id) === toID(id)) || null;

export function getHeldItemState(item, save) {
  const owned = (save.collection.items || []).some((entry) => toID(entry.id || entry) === toID(item.id));
  const affordable = save.wallet.balance >= item.price;
  return { owned, affordable, canPurchase: !owned && affordable, missingPB: Math.max(0, item.price - save.wallet.balance) };
}
