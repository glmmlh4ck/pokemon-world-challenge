import { describe, it, expect } from 'vitest';
import { applyFx } from '../src/game/playback.js';
import { translate } from '../src/engine/log.js';

const makeState = () => ({
  turn: 4,
  me: { species: 'Gengar', hp: 100, max: 100, item: 'Lum Berry', volatiles: {}, boosts: {} },
  foe: { species: 'Snorlax', hp: 200, max: 200, item: 'Leftovers', volatiles: {}, boosts: {} },
  fb: {},
});
const look = () => ({});

describe('regresión de mecánicas y reproducción visual', () => {
  it('la confusión no desaparece en el mismo turno en que se aplica', () => {
    const d = makeState();
    applyFx(d, ['-start', 'p1a: Gengar', 'move: Confusion'], look);
    applyFx(d, ['-end', 'p1a: Gengar', 'Confusion'], look);
    expect(d.me.volatiles.confusion).toBeDefined();
    applyFx(d, ['turn', '', '5'], look);
    applyFx(d, ['-end', 'p1a: Gengar', 'Confusion'], look);
    expect(d.me.volatiles.confusion).toBeUndefined();
  });

  it('una baya puede curar la confusión inmediatamente', () => {
    const d = makeState();
    applyFx(d, ['-start', 'p1a: Gengar', 'move: Confusion'], look);
    applyFx(d, ['-end', 'p1a: Gengar', 'Confusion', '[from] item: Lum Berry'], look);
    expect(d.me.volatiles.confusion).toBeUndefined();
  });

  it('Desarme actualiza el objeto y conserva cuál se ha perdido', () => {
    const d = makeState();
    applyFx(d, ['-enditem', 'p2a: Snorlax', 'Leftovers', '[from] move: Knock Off'], look);
    expect(d.foe.item).toBe('');
    expect(d.foe.removedItem).toBe('Leftovers');
  });

  it('el historial identifica el objeto quitado con Desarme', () => {
    const [entry] = translate(['|-enditem|p2a: Snorlax|Leftovers|[from] move: Knock Off'], 'Cintia');
    expect(entry.txt).toMatch(/perdió/i);
    expect(entry.txt).toMatch(/Leftovers/i);
    expect(entry.txt).toMatch(/Desarme|Knock Off/i);
  });
});


describe('formato del historial y cálculo de daño', () => {
  it('identifica al Pokémon rival con el nombre de su entrenador', () => {
    const entries = translate([
      '|switch|p2a: Alakazam|Alakazam, L50|100/100',
      '|move|p2a: Alakazam|Psychic|p1a: Snorlax',
    ], 'Azul');
    expect(entries.find((entry) => entry.cls === 'rival-action').txt).toBe('Alakazam de Azul usó Psíquico.');
  });

  it('añade al movimiento el porcentaje de PS perdido por el objetivo', () => {
    const entries = translate([
      '|switch|p2a: Alakazam|Alakazam, L50|100/100',
      '|switch|p1a: Snorlax|Snorlax, L50|200/200',
      '|move|p2a: Alakazam|Psychic|p1a: Snorlax',
      '|-damage|p1a: Snorlax|140/200',
    ], 'Azul');
    expect(entries.find((entry) => entry.cls === 'rival-action').txt).toContain('Quitó un 30% de PS.');
  });

  it('suma el daño de todos los impactos de un movimiento múltiple', () => {
    const entries = translate([
      '|switch|p2a: Cloyster|Cloyster, L50|100/100',
      '|switch|p1a: Snorlax|Snorlax, L50|200/200',
      '|move|p2a: Cloyster|Icicle Spear|p1a: Snorlax',
      '|-damage|p1a: Snorlax|180/200',
      '|-damage|p1a: Snorlax|160/200',
      '|-damage|p1a: Snorlax|140/200',
      '|-hitcount|p1a: Snorlax|3',
    ], 'Azul');
    expect(entries.find((entry) => entry.cls === 'rival-action').txt).toContain('Quitó un 30% de PS.');
  });
});


  it('calcula el porcentaje también cuando el historial empieza a mitad del combate', () => {
    const entries = translate([
      '|move|p1a: Gengar|Shadow Ball|p2a: Snorlax',
      '|-damage|p2a: Snorlax|150/200',
    ], 'Azul', {
      me: [{ active: true, name: 'Gengar', hp: 100, max: 100 }],
      foe: [{ active: true, name: 'Snorlax', hp: 200, max: 200 }],
    });
    expect(entries.find((entry) => entry.cls === 'player-action').txt).toContain('Quitó un 25% de PS.');
  });


  it('la reproducción refleja la transformación de Ditto', () => {
    const d = makeState();
    d.me.species = 'Ditto';
    const lookUp = (side, species) => side === 'foe' && species === 'Rhydon'
      ? { species: 'Rhydon', types: ['Ground', 'Rock'], moves: [{ name: 'Earthquake' }] }
      : {};
    applyFx(d, ['-transform', 'p1a: Ditto', 'p2a: Rhydon'], lookUp);
    expect(d.me.species).toBe('Rhydon');
    expect(d.me.types).toEqual(['Ground', 'Rock']);
  });
