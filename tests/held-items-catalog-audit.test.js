import { describe, it, expect } from 'vitest';
import { Dex } from '@pkmn/sim';
import { createBattle } from '../src/engine/index.js';
import { getHeldItemCatalog } from '../src/game/items.js';

const dex = Dex.forGen(9);
const catalog = getHeldItemCatalog();
const makeBattle = (item) => createBattle({
  playerTeam: [{ species: 'Pikachu', level: 50, item: item.name, ability: 'Static', moves: ['Thunderbolt'] }],
  foeTeam: [{ species: 'Snorlax', level: 50, moves: ['Splash'] }],
  decide: () => 'move 1',
  level: { priv: false },
  names: ['Auditoría', 'Rival'],
});

describe('auditoría completa del catálogo de objetos equipables', () => {
  it('no contiene IDs que falten en la Pokédex de objetos de Gen 9', () => {
    const missing = catalog.filter((entry) => !dex.items.get(entry.id).exists).map((entry) => entry.id);
    expect(missing).toEqual([]);
  });

  it('cada objeto del catálogo conserva sus datos de efecto en el Pokédex del simulador', () => {
    const missing = catalog.filter((entry) => {
      const item = dex.items.get(entry.id);
      return !item.exists || !(item.fling || item.isBerry || item.megaStone || item.megaEvolves
        || item.zMove || item.itemUser || item.onPlate || item.onDrive || item.onMemory
        || item.onPrimal || item.onModifyDamage || item.onModifyAtk || item.onModifySpA
        || item.onModifySpe || item.onModifyDef || item.onModifySpD || item.onStart
        || item.onResidual || item.onAfterMove || item.onDamagingHit || item.onTryEat);
    }).map((entry) => entry.id);
    expect(missing).toEqual([]);
  });

  it.each(catalog.map((entry) => [entry.name, entry]))('%s se equipa y se procesa en un combate real del simulador', (_name, entry) => {
    const battle = makeBattle(entry);
    const active = battle.state().me[0];
    expect(active.item).toBe(entry.name);
    expect(battle.act('move 1')).toBe(true);
    expect(battle.state().me[0].item).toBe(entry.name);
  });
});
